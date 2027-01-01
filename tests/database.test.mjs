import test from "node:test";
import assert from "node:assert/strict";
import { database, other } from "./db.mjs";
test("clean install, revisions, filtering, isolated owners and anonymous clicks", async () => {
  const db = await database();
  try {
    const query = async (sql, args = []) =>
      (await db.query("select " + sql + " as result", args)).rows[0].result;
    const load = () => query("get_directory_state()"),
      save = (d) => query("save_directory_state($1)", [JSON.stringify(d)]);
    const d = await load();
    assert.deepEqual(d.rows, []);
    const space = d.spaces[0].id,
      id = crypto.randomUUID(),
      tid = crypto.randomUUID();
    const product = {
      id: tid,
      live: true,
      cat: "Video, Editing",
      spaces: [space],
      tags: ["A"],
      name: "Test",
      landing: "secret",
      url: "https://example.org",
    };
    d.rows = [
      product,
      ...[
        { live: false },
        { cat: "Audio" },
        { tags: [] },
        { spaces: [] },
        { cat: "Another" },
        {},
      ].map((x) => ({ ...product, id: crypto.randomUUID(), ...x })),
    ];
    d.widgets = [
      {
        id,
        space,
        category_ids: ["Editing"],
        tag_ids: ["A"],
        pinned_tool_ids: [d.rows[5].id, d.rows[1].id, d.rows[4].id],
        excluded_tool_ids: [d.rows[6].id],
      },
    ];
    assert.equal((await save(d)).revision, 1);
    await assert.rejects(save(d));
    await db.exec(`set test.uid='${other}'`);
    assert.deepEqual((await load()).rows, []);
    await assert.rejects(save(d));
    await db.exec("set role anon");
    await assert.rejects(load());
    await assert.rejects(query("doc from aad_private.library"));
    const pub = await query("read_widget($1)", [id]);
    assert.deepEqual(
      pub.rows.map((x) => x.id),
      [tid, d.rows[5].id],
    );
    assert(!JSON.stringify(pub).includes("secret"));
    for (const t of [tid, d.rows[1].id])
      await db.query("select record_widget_click($1,$2)", [id, t]);
    await db.exec("set role authenticated");
    assert.deepEqual((await load()).events, []);
    await db.exec(`set test.uid='${d.id}'`);
    const after = await load();
    assert.equal(after.events.length, 1);
    after.widgets = [];
    await save(after);
    assert.equal(await query("read_widget($1)", [id]), null);
  } finally {
    await db.close();
  }
});

test("handpicked embeds respect order and exclude unselected and future links", async () => {
  const db = await database();
  try {
    const d = (await db.query("select get_directory_state() as doc")).rows[0].doc;
    d.rows = ["one", "two", "later"].map(name=>({id:crypto.randomUUID(), name, live:true, tags:[], spaces:[]}));
    const order = [d.rows[1].id,d.rows[0].id];
    const id = crypto.randomUUID();
    d.widgets = [{id, manual_only:true, pinned_tool_ids:[...order].reverse(), product_order:order, category_ids:[],tag_ids:[],excluded_tool_ids:[]}];
    await db.query("select save_directory_state($1)",[JSON.stringify(d)]);
    await db.exec("set role anon");
    const result=(await db.query("select read_widget($1) as doc",[id])).rows[0].doc;
    assert.deepEqual(result.rows.map(r=>r.id),order);
  } finally {await db.close()}
});
