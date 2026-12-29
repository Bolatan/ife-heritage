import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { RecordItem } from "../../shared/model";
import catalog from "../../shared/catalog.json";
import "./style.css";
const API = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(
  /\/$/,
  "",
);
const kinds = [
  ...catalog
    .filter(
      (x) =>
        ![
          "royal",
          "memorial",
          "diaspora",
          "quiz",
          "assistant",
          "contribute",
          "today",
          "notification",
        ].includes(x.id),
    )
    .map((x) => ({ id: x.id, en: x.en })),
  { id: "notification", en: "Announcements" },
];
const blank: RecordItem = {
  id: "",
  kind: "history",
  title: "",
  titleYo: "",
  body: "",
  bodyYo: "",
  sources: [],
  verification: "unverified",
  state: "review",
  quarter: "",
  life: "unknown",
  profession: "",
  period: "",
  media: [],
};
function App() {
  const [token, setToken] = useState(""),
    [role, setRole] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [page, setPage] = useState("Overview"),
    [list, setList] = useState<RecordItem[]>([]),
    [other, setOther] = useState<any[]>([]),
    [edit, setEdit] = useState<RecordItem | null>(null),
    [query, setQuery] = useState(""),
    [kind, setKind] = useState(""),
    [state, setState] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [rights, setRights] = useState(""),
    [caption, setCaption] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [newUser, setNewUser] = useState({
      email: "",
      password: "",
      role: "historian",
    });
  const review = ["super-admin", "cultural-reviewer"].includes(role);
  async function api(path: string, init: RequestInit = {}) {
    const res = await fetch(API + path, {
      ...init,
      headers: {
        ...(init.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...init.headers,
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      if (res.status === 401 && token) {
        setToken("");
        setRole("");
      }
      throw Error(err.error || "Request failed");
    }
    return res.json();
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    setList(await api("/api/admin/content"));
  }
  useEffect(() => {
    if (!token) return;
    void run(async () => {
      await refresh();
      if (["Submissions", "Audit", "Users"].includes(page))
        setOther(await api("/api/admin/" + page.toLowerCase()));
    });
  }, [token, page]);
  const field = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    type = "text",
  ) => (
    <label>
      {label}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
  const select = (
    label: string,
    value: string,
    options: { value: string; label: string }[],
    onChange: (v: string) => void,
  ) => (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const opts = (values: string[]) =>
    values.map((x) => ({ value: x, label: x || "Not specified" }));
  if (!token)
    return (
      <main className="login">
        <section className="login-brand">
          <span className="eyebrow">ILÉ-IFẸ̀ HERITAGE</span>
          <h1>
            Preserve the stories.
            <br />
            Honour our people.
          </h1>
          <p>
            Content studio for the historical and cultural archive of Ilé-Ifẹ̀.
          </p>
        </section>
        <form
          className="login-form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const r = await api("/api/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
              });
              setToken(r.token);
              setRole(r.role);
              setPassword("");
            });
          }}
        >
          <h2>Administrator sign in</h2>
          {field("Email", email, setEmail, "email")}
          {field("Password", password, setPassword, "password")}
          <button disabled={busy}>Sign in</button>
          {notice && <p role="alert">{notice}</p>}
        </form>
      </main>
    );
  const filtered = list.filter(
    (r) =>
      (!kind || r.kind === kind) &&
      (!state || r.state === state) &&
      [r.title, r.quarter, r.body]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="layout">
      <aside>
        <div className="brand">
          ILÉ-IFẸ̀<small>HERITAGE / STUDIO</small>
        </div>
        <nav>
          {[
            "Overview",
            "Content",
            "Submissions",
            ...(role === "super-admin" ? ["Users", "Audit"] : []),
          ].map((p) => (
            <button
              className={page === p ? "selected" : ""}
              key={p}
              onClick={() => {
                setPage(p);
                setEdit(null);
                setOther([]);
              }}
            >
              {p}
            </button>
          ))}
        </nav>
        <div className="account">
          <small>{email}</small>
          <small>{role}</small>
          <button
            onClick={() => {
              setToken("");
              setRole("");
              setList([]);
              setEdit(null);
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <span className="eyebrow">CONTENT MANAGEMENT</span>
            <h1>{edit ? "Edit archive record" : page}</h1>
          </div>
          <button
            className="secondary"
            onClick={() => void run(refresh)}
            disabled={busy}
          >
            Refresh
          </button>
        </header>
        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}
        {edit ? (
          <form
            className="panel editor"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await api("/api/admin/content/" + encodeURIComponent(edit.id), {
                  method: "PUT",
                  body: JSON.stringify(edit),
                });
                await refresh();
                setEdit(null);
                setNotice("Saved for review");
              });
            }}
          >
            <div className="toolbar">
              <button
                type="button"
                className="secondary"
                onClick={() => setEdit(null)}
              >
                Back
              </button>
              <button disabled={busy || !edit.id}>Save for review</button>
            </div>
            <div className="formgrid">
              {field("Record ID (slug)", edit.id, (v) =>
                setEdit({ ...edit, id: v }),
              )}
              {select(
                "Module",
                edit.kind,
                kinds.map((k) => ({ value: k.id, label: k.en })),
                (v) => setEdit({ ...edit, kind: v }),
              )}
              {field("English title", edit.title, (v) =>
                setEdit({ ...edit, title: v }),
              )}
              {field("Yorùbá title", edit.titleYo, (v) =>
                setEdit({ ...edit, titleYo: v }),
              )}
              {select(
                "Quarter",
                edit.quarter,
                opts([
                  "",
                  "Iremo",
                  "Moore",
                  "Ilode",
                  "Ilare",
                  "Okerewe",
                  "Iraye",
                ]),
                (v) => setEdit({ ...edit, quarter: v }),
              )}
              {select(
                "Living status",
                edit.life,
                opts(["unknown", "living", "deceased"]),
                (v) => setEdit({ ...edit, life: v }),
              )}
              {field("Profession", edit.profession, (v) =>
                setEdit({ ...edit, profession: v }),
              )}
              {field("Period", edit.period, (v) =>
                setEdit({ ...edit, period: v }),
              )}
              {select(
                "Verification",
                edit.verification,
                opts([
                  "unverified",
                  "needs-review",
                  "sourced",
                  "oral-tradition",
                  "disputed",
                ]),
                (v) => setEdit({ ...edit, verification: v }),
              )}
              {field(
                "Anniversary / event date",
                edit.eventDate || "",
                (v) => setEdit({ ...edit, eventDate: v || undefined }),
                "date",
              )}
              {field(
                "Latitude",
                edit.latitude?.toString() || "",
                (v) =>
                  setEdit({ ...edit, latitude: v ? Number(v) : undefined }),
                "number",
              )}
              {field(
                "Longitude",
                edit.longitude?.toString() || "",
                (v) =>
                  setEdit({ ...edit, longitude: v ? Number(v) : undefined }),
                "number",
              )}
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!edit.royal}
                  onChange={(e) =>
                    setEdit({ ...edit, royal: e.target.checked })
                  }
                />
                Royal heritage
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!edit.diaspora}
                  onChange={(e) =>
                    setEdit({ ...edit, diaspora: e.target.checked })
                  }
                />
                Diaspora
              </label>
            </div>
            <label>
              English article
              <textarea
                rows={8}
                value={edit.body}
                onChange={(e) => setEdit({ ...edit, body: e.target.value })}
              />
            </label>
            <label>
              Yorùbá article
              <textarea
                rows={8}
                value={edit.bodyYo}
                onChange={(e) => setEdit({ ...edit, bodyYo: e.target.value })}
              />
            </label>
            {field("Public verification note", edit.stateNote || "", (v) =>
              setEdit({ ...edit, stateNote: v }),
            )}
            <h2>Evidence and references</h2>
            {edit.sources.map((s, i) => (
              <div className="source" key={i}>
                {field("Source label", s.label, (v) =>
                  setEdit({
                    ...edit,
                    sources: edit.sources.map((a, j) =>
                      j === i ? { ...a, label: v } : a,
                    ),
                  }),
                )}
                {field("HTTPS URL", s.url, (v) =>
                  setEdit({
                    ...edit,
                    sources: edit.sources.map((a, j) =>
                      j === i ? { ...a, url: v } : a,
                    ),
                  }),
                )}
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    setEdit({
                      ...edit,
                      sources: edit.sources.filter((_, j) => i !== j),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="secondary"
              onClick={() =>
                setEdit({
                  ...edit,
                  sources: [...edit.sources, { label: "", url: "" }],
                })
              }
            >
              Add reference
            </button>
            <h2>Media and rights</h2>
            {edit.media.map((m) => (
              <div key={m.id} className="source">
                <span>
                  {m.caption} · {m.mime} · {m.rights}
                </span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    setEdit({
                      ...edit,
                      media: edit.media.filter((x) => x.id !== m.id),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/mp4,video/mp4,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            {field("Caption", caption, setCaption)}
            {field("Licence / permission evidence", rights, setRights)}
            <button
              type="button"
              disabled={!file || rights.length < 5 || busy}
              onClick={() =>
                void run(async () => {
                  const form = new FormData();
                  form.append("file", file!);
                  form.append("rights", rights);
                  form.append("caption", caption);
                  const m = await api("/api/admin/media", {
                    method: "POST",
                    body: form,
                  });
                  setEdit({ ...edit, media: [...edit.media, m] });
                  setFile(null);
                  setCaption("");
                  setRights("");
                })
              }
            >
              Upload to GridFS
            </button>
          </form>
        ) : page === "Overview" ? (
          <>
            <div className="metrics">
              {[
                ["Records", list.length],
                [
                  "Published",
                  list.filter((r) => r.state === "published").length,
                ],
                [
                  "Needs review",
                  list.filter((r) => r.state === "review").length,
                ],
                ["Biographies", list.filter((r) => r.kind === "person").length],
              ].map(([k, v]) => (
                <div className="panel metric" key={k}>
                  <span>{k}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div className="panel">
              <h2>Archive by module</h2>
              {kinds.map((k) => (
                <div className="barrow" key={k.id}>
                  <span>{k.en}</span>
                  <div className="track">
                    <div
                      style={{
                        width:
                          (list.filter((r) => r.kind === k.id).length /
                            Math.max(1, list.length)) *
                            100 +
                          "%",
                      }}
                    />
                  </div>
                  <b>{list.filter((r) => r.kind === k.id).length}</b>
                </div>
              ))}
            </div>
          </>
        ) : page === "Content" ? (
          <>
            <div className="toolbar">
              <input
                placeholder="Search records"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="">All modules</option>
                {kinds.map((k) => (
                  <option value={k.id} key={k.id}>
                    {k.en}
                  </option>
                ))}
              </select>
              <select value={state} onChange={(e) => setState(e.target.value)}>
                <option value="">All states</option>
                {["published", "review", "archived"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <button onClick={() => setEdit({ ...blank })}>New record</button>
            </div>
            <div className="panel tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Module</th>
                    <th>Evidence</th>
                    <th>State</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <b>{r.title}</b>
                        <small>
                          {r.quarter} {r.period}
                        </small>
                      </td>
                      <td>{r.kind}</td>
                      <td>{r.verification}</td>
                      <td>
                        <span className={"tag " + r.state}>{r.state}</span>
                      </td>
                      <td>
                        <div className="actions">
                          <button
                            className="secondary"
                            onClick={() => setEdit({ ...r })}
                          >
                            Edit
                          </button>
                          {review &&
                            ["published", "archived"]
                              .filter((x) => x !== r.state)
                              .map((x) => (
                                <button
                                  className="secondary"
                                  key={x}
                                  disabled={busy}
                                  onClick={() =>
                                    void run(async () => {
                                      await api(
                                        "/api/admin/content/" + r.id + "/state",
                                        {
                                          method: "POST",
                                          body: JSON.stringify({ state: x }),
                                        },
                                      );
                                      await refresh();
                                    })
                                  }
                                >
                                  {x === "published" ? "Publish" : "Archive"}
                                </button>
                              ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : page === "Submissions" ? (
          <div className="panel">
            {other.length === 0 && <p>No submissions.</p>}
            {other.map((r) => (
              <article key={r._id}>
                <h2>{r.title}</h2>
                <p>
                  {r.kind} · {r.state}
                </p>
                <p>{r.body}</p>
                <p>{r.source}</p>
                {review &&
                  r.state === "pending" &&
                  ["accepted", "rejected"].map((s) => (
                    <button
                      key={s}
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await api("/api/admin/submissions/" + r._id, {
                            method: "POST",
                            body: JSON.stringify({ state: s }),
                          });
                          setOther(await api("/api/admin/submissions"));
                        })
                      }
                    >
                      {s}
                    </button>
                  ))}
              </article>
            ))}
          </div>
        ) : page === "Users" ? (
          <>
            <form
              className="panel editor"
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  await api("/api/admin/users", {
                    method: "POST",
                    body: JSON.stringify(newUser),
                  });
                  setOther(await api("/api/admin/users"));
                  setNewUser({ ...newUser, email: "", password: "" });
                });
              }}
            >
              {field(
                "New user email",
                newUser.email,
                (v) => setNewUser({ ...newUser, email: v }),
                "email",
              )}
              {field(
                "Initial password (14+ characters)",
                newUser.password,
                (v) => setNewUser({ ...newUser, password: v }),
                "password",
              )}
              {select(
                "Role",
                newUser.role,
                opts([
                  "super-admin",
                  "content-admin",
                  "historian",
                  "cultural-reviewer",
                  "biographical-researcher",
                  "contributor",
                ]),
                (v) => setNewUser({ ...newUser, role: v }),
              )}
              <button disabled={busy}>Create user</button>
            </form>
            <div className="panel">
              {other.map((u) => (
                <p key={u._id}>
                  {u.email} · {u.role}
                </p>
              ))}
            </div>
          </>
        ) : (
          <div className="panel">
            {other.map((a) => (
              <p key={a._id}>
                {new Date(a.at).toLocaleString()} · {a.actor} · {a.action} ·{" "}
                {a.target}
              </p>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
