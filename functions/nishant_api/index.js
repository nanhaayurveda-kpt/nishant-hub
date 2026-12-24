"use strict";

const crypto = require("crypto");
const { zcAuth, UserManagement } = require("@zcatalyst/auth");
const { Datastore } = require("@zcatalyst/datastore");

const PART_SIZE = 8000;

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      if (!raw) {
        return resolve({});
      }
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function getQuery(req) {
  const parts = req.url.split("?");
  return new URLSearchParams(parts[1] || "");
}

function isAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD || "";
  const given = String(req.headers["x-admin-password"] || "");
  if (!expected || !given) {
    return false;
  }
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// Reads every row of a table, page by page
async function getAllRows(table) {
  const all = [];
  let hasNext = true;
  let nextToken = undefined;
  while (hasNext) {
    const page = await table.getPagedRows({ nextToken, maxRows: 200 });
    (page.data || []).forEach((row) => all.push(row));
    hasNext = page.more_records === true;
    nextToken = page.next_token;
  }
  return all;
}

// Finds the single counter row, or creates it on first use
async function getCounterRow(table) {
  const page = await table.getPagedRows({ maxRows: 1 });
  const rows = page.data || [];
  if (rows.length > 0) {
    return rows[0];
  }
  return await table.insertRow({ views: 0 });
}

function splitContent(text) {
  const parts = [];
  for (let i = 0; i < text.length; i += PART_SIZE) {
    parts.push(text.slice(i, i + PART_SIZE));
  }
  return parts;
}

async function saveParts(partsTable, chapterId, content) {
  const pieces = splitContent(content);
  for (let i = 0; i < pieces.length; i++) {
    await partsTable.insertRow({
      chapter_id: String(chapterId),
      part_no: i + 1,
      content: pieces[i],
    });
  }
}

async function deleteParts(partsTable, chapterId) {
  const rows = await getAllRows(partsTable);
  for (const row of rows) {
    if (String(row.chapter_id) === String(chapterId)) {
      await partsTable.deleteRow(String(row.ROWID));
    }
  }
}

async function findChapterBySlug(chaptersTable, slug) {
  const rows = await getAllRows(chaptersTable);
  return rows.find((row) => row.slug === slug) || null;
}

function isApproved(row) {
  return String(row.approved) === "true";
}

async function getLoggedInUser() {
  try {
    const userManagement = new UserManagement();
    const user = await userManagement.getCurrentUser();
    if (!user || !user.user_id) {
      return null;
    }
    const full = [user.first_name, user.last_name].filter(Boolean).join(" ");
    const name = full || String(user.email_id || "").split("@")[0];
    return { id: String(user.user_id), name: name };
  } catch (e) {
    return null;
  }
}

module.exports = async (req, res) => {
  try {
    await zcAuth.init(req);
    const datastore = new Datastore();
    const path = req.url.split("?")[0];
    const query = getQuery(req);

    // ---- Page view counter ----
    if (path === "/views" && req.method === "GET") {
      const table = datastore.table("page_views");
      const row = await getCounterRow(table);
      return sendJson(res, 200, { count: Number(row.views) });
    }

    if (path === "/views" && req.method === "POST") {
      const table = datastore.table("page_views");
      const row = await getCounterRow(table);
      // Counting is paused: each count used one Datastore Update from the free tier
      return sendJson(res, 200, { count: Number(row.views) });
    }

    const chaptersTable = datastore.table("chapters");
    const partsTable = datastore.table("chapter_parts");

    // ---- Public: chapter as a readable HTML page ----
    if (path === "/read" && req.method === "GET") {
      const slug = query.get("slug") || "";
      const chapter = await findChapterBySlug(chaptersTable, slug);
      if (!chapter) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("Chapter not found");
      }
      const allParts = await getAllRows(partsTable);
      const content = allParts
        .filter((p) => String(p.chapter_id) === String(chapter.ROWID))
        .sort((a, b) => Number(a.part_no) - Number(b.part_no))
        .map((p) => p.content)
        .join("");
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy":
          "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox",
      });
      return res.end(content);
    }

    // ---- Public: list of chapters ----
    if (path === "/chapters" && req.method === "GET") {
      const rows = await getAllRows(chaptersTable);
      const list = rows.map((row) => ({
        title: row.title,
        slug: row.slug,
        subject: row.subject,
      }));
      return sendJson(res, 200, { chapters: list });
    }

    // ---- Public: one chapter with full content ----
    if (path === "/chapter" && req.method === "GET") {
      const slug = query.get("slug") || "";
      const chapter = await findChapterBySlug(chaptersTable, slug);
      if (!chapter) {
        return sendJson(res, 404, { error: "Chapter not found" });
      }
      const allParts = await getAllRows(partsTable);
      const content = allParts
        .filter((p) => String(p.chapter_id) === String(chapter.ROWID))
        .sort((a, b) => Number(a.part_no) - Number(b.part_no))
        .map((p) => p.content)
        .join("");
      return sendJson(res, 200, {
        title: chapter.title,
        slug: chapter.slug,
        subject: chapter.subject,
        content: content,
      });
    }
    // ---- Public: full links of all chapters ----
    if (path === "/links" && req.method === "GET") {
      const rows = await getAllRows(chaptersTable);
      const base =
        "https://www.nishantsoftwares.in/server/nishant_api/chapter?slug=";
      const text = rows
        .map((row) => base + encodeURIComponent(row.slug))
        .join("\n");
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end(text);
    }

    const commentsTable = datastore.table("comments");

    // ---- Logged-in user ----
    if (path === "/me" && req.method === "GET") {
      const user = await getLoggedInUser();
      if (!user) {
        return sendJson(res, 401, { error: "Not logged in" });
      }
      return sendJson(res, 200, user);
    }

    // ---- Public: approved comments of a chapter ----
    if (path === "/comments" && req.method === "GET") {
      const slug = query.get("slug") || "";
      const rows = await getAllRows(commentsTable);
      const list = rows
        .filter((r) => r.chapter_slug === slug && isApproved(r))
        .map((r) => ({ name: r.name, text: r.text, time: r.CREATEDTIME }));
      return sendJson(res, 200, { comments: list });
    }

    // ---- Logged-in: send a comment, it waits for approval ----
    if (path === "/comments" && req.method === "POST") {
      const user = await getLoggedInUser();
      if (!user) {
        return sendJson(res, 401, { error: "Not logged in" });
      }
      const slug = query.get("slug") || "";
      const chapter = await findChapterBySlug(chaptersTable, slug);
      if (!chapter) {
        return sendJson(res, 404, { error: "Chapter not found" });
      }
      const body = await readBody(req);
      const text = String(body.text || "").trim();
      if (!text || text.length > 1000) {
        return sendJson(res, 400, {
          error: "Text must be 1 to 1000 characters",
        });
      }
      const rows = await getAllRows(commentsTable);
      const waiting = rows.filter(
        (r) => r.user_id === user.id && !isApproved(r),
      ).length;
      if (waiting >= 5) {
        return sendJson(res, 429, { error: "Too many comments waiting" });
      }
      await commentsTable.insertRow({
        chapter_slug: slug,
        user_id: user.id,
        name: user.name.slice(0, 60),
        text: text,
        approved: false,
      });
      return sendJson(res, 200, { ok: true });
    }

    // ---- Admin: waiting comments ----
    if (path === "/admin/comments" && req.method === "GET") {
      if (!isAdmin(req)) {
        return sendJson(res, 401, { error: "Wrong password" });
      }
      const rows = await getAllRows(commentsTable);
      const list = rows
        .filter((r) => !isApproved(r))
        .map((r) => ({
          id: String(r.ROWID),
          slug: r.chapter_slug,
          name: r.name,
          text: r.text,
        }));
      return sendJson(res, 200, { comments: list });
    }

    // ---- Admin: approve a comment ----
    if (path === "/admin/comments" && req.method === "PUT") {
      if (!isAdmin(req)) {
        return sendJson(res, 401, { error: "Wrong password" });
      }
      const id = query.get("id") || "";
      await commentsTable.updateRow({ ROWID: id, approved: true });
      return sendJson(res, 200, { ok: true });
    }

    // ---- Admin: delete a comment ----
    if (path === "/admin/comments" && req.method === "DELETE") {
      if (!isAdmin(req)) {
        return sendJson(res, 401, { error: "Wrong password" });
      }
      const id = query.get("id") || "";
      await commentsTable.deleteRow(id);
      return sendJson(res, 200, { ok: true });
    }

    // ---- Admin routes ----
    if (path === "/admin/login" && req.method === "POST") {
      if (!isAdmin(req)) {
        return sendJson(res, 401, { error: "Wrong password" });
      }
      return sendJson(res, 200, { ok: true });
    }

    if (path === "/chapters" && req.method === "POST") {
      if (!isAdmin(req)) {
        return sendJson(res, 401, { error: "Wrong password" });
      }
      const body = await readBody(req);
      if (!body.title || !body.slug || !body.subject || !body.content) {
        return sendJson(res, 400, {
          error: "title, slug, subject, content required",
        });
      }
      const existing = await findChapterBySlug(chaptersTable, body.slug);
      if (existing) {
        return sendJson(res, 409, { error: "Slug already exists" });
      }
      const row = await chaptersTable.insertRow({
        title: body.title,
        slug: body.slug,
        subject: body.subject,
      });
      await saveParts(partsTable, row.ROWID, body.content);
      return sendJson(res, 200, { ok: true, slug: body.slug });
    }

    if (path === "/chapters" && req.method === "PUT") {
      if (!isAdmin(req)) {
        return sendJson(res, 401, { error: "Wrong password" });
      }
      const slug = query.get("slug") || "";
      const body = await readBody(req);
      const chapter = await findChapterBySlug(chaptersTable, slug);
      if (!chapter) {
        return sendJson(res, 404, { error: "Chapter not found" });
      }
      const update = { ROWID: String(chapter.ROWID) };
      if (body.title && body.title !== chapter.title) {
        update.title = body.title;
      }
      if (body.subject && body.subject !== chapter.subject) {
        update.subject = body.subject;
      }
      // Skip the Update request when only the content has changed
      if (Object.keys(update).length > 1) {
        await chaptersTable.updateRow(update);
      }
      if (body.content) {
        await deleteParts(partsTable, chapter.ROWID);
        await saveParts(partsTable, chapter.ROWID, body.content);
      }
      return sendJson(res, 200, { ok: true, slug: slug });
    }

    if (path === "/chapters" && req.method === "DELETE") {
      if (!isAdmin(req)) {
        return sendJson(res, 401, { error: "Wrong password" });
      }
      const slug = query.get("slug") || "";
      const chapter = await findChapterBySlug(chaptersTable, slug);
      if (!chapter) {
        return sendJson(res, 404, { error: "Chapter not found" });
      }
      await deleteParts(partsTable, chapter.ROWID);
      await chaptersTable.deleteRow(String(chapter.ROWID));
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: "Server error" });
  }
};
