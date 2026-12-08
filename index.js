// RADAR DE PROMOÇÕES — v1 (Cloudflare Worker + D1). Edite só as 3 linhas abaixo.
const WHATSAPP_URL = "https://chat.whatsapp.com/COLE_AQUI";
const INSTAGRAM_URL = "";
const YOUTUBE_URL = "";

const CATS = ["Eletrônicos","Celulares","Informática","Casa e decoração","Eletrodomésticos","Beleza","Moda","Esportes","Games","Acessórios","Ferramentas","Automotivo","Pets","Outros"];
const PLATS = ["Mercado Livre","Shopee","TikTok Shop"];

const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl = c => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const money = v => {
  let s = String(v || "").trim();
  if (!s) return null;
  s = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = parseFloat(s);
  return isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};
const fmt = s => s ? new Date(s.replace(" ", "T") + "Z").toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "";
const https = s => /^https:\/\/\S+$/.test(s || "");
const html = (b, status = 200, h = {}) => new Response(b, { status, headers: { "content-type": "text/html;charset=utf-8", ...h } });
const redir = (to, h = {}) => new Response(null, { status: 303, headers: { location: to, ...h } });

const CSS = `:root{--g:#0a8f3c;--r:#d7263d}*{box-sizing:border-box}body{margin:0;font:16px/1.4 system-ui,sans-serif;color:#14231a;background:#f6f8f6}header{background:#fff;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid var(--g);position:sticky;top:0;z-index:5}header a{color:inherit;text-decoration:none;font-weight:800;font-size:20px}header a span{color:var(--r)}main{max-width:1000px;margin:auto;padding:16px}.hero{background:var(--g);color:#fff;border-radius:16px;padding:20px;margin-bottom:16px}.hero h1{margin:0 0 8px;font-size:24px}.wa{display:block;background:#fff;color:var(--g);text-align:center;font-weight:800;padding:16px;border-radius:12px;text-decoration:none;font-size:18px;margin-top:12px}.wa.fix{position:fixed;bottom:12px;left:12px;right:12px;background:var(--g);color:#fff;box-shadow:0 4px 14px #0004;z-index:9;margin:0}form.s{display:flex;gap:8px}input,select,textarea{width:100%;padding:12px;border:1px solid #bcc;border-radius:10px;font:inherit;margin:4px 0}.chips{display:flex;gap:8px;overflow-x:auto;padding:12px 0}.chips a{white-space:nowrap;padding:8px 14px;border-radius:99px;background:#fff;border:1px solid #cdd;color:inherit;text-decoration:none}.chips a.on{background:var(--g);color:#fff}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}.c{background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e2e8e2;display:flex;flex-direction:column}.c img{width:100%;aspect-ratio:1;object-fit:contain}.b{padding:12px;display:flex;flex-direction:column;gap:6px}.b h3{margin:0;font-size:15px}.p{font-size:24px;font-weight:800;color:var(--g)}.off{background:var(--r);color:#fff;padding:2px 8px;border-radius:6px}.cp{border:1px dashed var(--g);padding:6px;border-radius:8px;font-size:14px}.btn{background:var(--r);color:#fff;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700;border:0;font-size:16px;cursor:pointer;display:block;width:100%}.btn.g{background:var(--g)}.btn.gr{background:#667}footer{padding:24px 16px 90px;text-align:center;font-size:13px;color:#566}.box{background:#fff;border:1px solid #e2e8e2;border-radius:14px;padding:14px;margin-bottom:12px}small{color:#566}`;

const page = (title, body, extra = "") => html(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title><meta name="description" content="Ofertas e cupons verificados do Mercado Livre, Shopee e TikTok Shop."><style>${CSS}</style></head><body><header><a href="/">Radar <span>de Promoções</span></a></header><main>${body}</main><footer>Links de afiliado: podemos receber comissão se você comprar, sem custo extra para você. <a href="/transparencia">Saiba mais</a><br>Preços e cupons podem mudar; confira sempre na loja.${[INSTAGRAM_URL, YOUTUBE_URL].some(Boolean) ? "<br>" + (INSTAGRAM_URL ? `<a href="${e(INSTAGRAM_URL)}">Instagram</a> ` : "") + (YOUTUBE_URL ? `<a href="${e(YOUTUBE_URL)}">YouTube</a>` : "") : ""}</footer>${extra}</body></html>`);

let ready;
const init = db => (ready ??= db.prepare(`CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,platform TEXT,category TEXT,image TEXT,url TEXT UNIQUE NOT NULL,price INTEGER NOT NULL,old_price INTEGER,coupon TEXT,coupon_rules TEXT,active INTEGER DEFAULT 1,expires_at TEXT,verified_at TEXT DEFAULT CURRENT_TIMESTAMP,clicks INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP)`).run());

const LIVE = "active=1 AND (expires_at IS NULL OR expires_at>datetime('now','-3 hours'))";

const card = o => {
  const d = o.old_price > o.price ? Math.round((1 - o.price / o.old_price) * 100) : 0;
  return `<article class="c">${o.image ? `<img src="${e(o.image)}" alt="${e(o.title)}" loading="lazy">` : ""}<div class="b"><small>${e(o.platform)}</small><h3>${e(o.title)}</h3>${d ? `<div><s>${brl(o.old_price)}</s> <span class="off">-${d}%</span></div>` : ""}<div class="p">${brl(o.price)}</div>${o.coupon ? `<div class="cp">Cupom: <b>${e(o.coupon)}</b> ${e(o.coupon_rules)}</div>` : ""}<small>Verificado em ${fmt(o.verified_at)}</small><a class="btn" href="/go/${o.id}" rel="sponsored nofollow noopener" target="_blank">Ver oferta</a></div></article>`;
};

async function home(u, env) {
  const q = u.searchParams.get("q") || "", cat = u.searchParams.get("cat") || "", pl = u.searchParams.get("pl") || "";
  let sql = `SELECT * FROM offers WHERE ${LIVE}`; const a = [];
  if (q) { sql += " AND title LIKE ?"; a.push(`%${q}%`); }
  if (cat) { sql += " AND category=?"; a.push(cat); }
  if (pl) { sql += " AND platform=?"; a.push(pl); }
  const { results } = await env.DB.prepare(sql + " ORDER BY created_at DESC LIMIT 60").bind(...a).all();
  const chip = (l, k, v, on) => `<a class="${on ? "on" : ""}" href="/?${k}=${encodeURIComponent(v)}">${e(l)}</a>`;
  const wa = `<a class="wa fix" href="${e(WHATSAPP_URL)}" target="_blank" rel="noopener">Entrar no grupo de ofertas do WhatsApp</a>`;
  return page("Radar de Promoções — ofertas e cupons verificados", `
<section class="hero"><h1>Ofertas e cupons verificados</h1><div>Mercado Livre, Shopee e TikTok Shop. Entre no grupo e receba as melhores antes de acabar.</div><a class="wa" href="${e(WHATSAPP_URL)}" target="_blank" rel="noopener">Entrar no grupo do WhatsApp</a></section>
<form class="s" action="/"><input name="q" value="${e(q)}" placeholder="Buscar produto" type="search"><button class="btn g" style="width:auto">Buscar</button></form>
<nav class="chips"><a class="${!cat && !pl ? "on" : ""}" href="/">Todas</a>${PLATS.map(p => chip(p, "pl", p, p === pl)).join("")}${CATS.map(c => chip(c, "cat", c, c === cat)).join("")}</nav>
<div class="grid">${results.length ? results.map(card).join("") : "<p>Nenhuma oferta encontrada agora.</p>"}</div>`, wa);
}

async function go(id, env) {
  const o = await env.DB.prepare("SELECT url FROM offers WHERE id=?").bind(id).first();
  if (!o) return new Response("Oferta não encontrada", { status: 404 });
  await env.DB.prepare("UPDATE offers SET clicks=clicks+1 WHERE id=?").bind(id).run();
  return new Response(null, { status: 302, headers: { location: o.url, "cache-control": "no-store" } });
}

const token = async env => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(env.ADMIN_PASSWORD + "|radar")))].map(b => b.toString(16).padStart(2, "0")).join("");
const authed = async (req, env) => !!env.ADMIN_PASSWORD && (req.headers.get("cookie") || "").match(/adm=([a-f0-9]+)/)?.[1] === await token(env);
const opts = l => l.map(x => `<option>${e(x)}</option>`).join("");

async function admin(req, u, env) {
  const p = u.pathname;
  if (p === "/admin/login" && req.method === "POST") {
    const f = await req.formData();
    if (env.ADMIN_PASSWORD && f.get("password") === env.ADMIN_PASSWORD)
      return redir("/admin", { "set-cookie": `adm=${await token(env)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000` });
    return page("Entrar", `<div class="box"><b>Senha incorreta.</b></div><a class="btn" href="/admin">Tentar de novo</a>`);
  }
  if (!(await authed(req, env)))
    return page("Admin", `<form class="box" method="post" action="/admin/login"><h2>Painel</h2><input type="password" name="password" placeholder="Senha" autocomplete="current-password"><button class="btn g">Entrar</button>${env.ADMIN_PASSWORD ? "" : "<p><b>Configure o segredo ADMIN_PASSWORD na Cloudflare.</b></p>"}</form>`);

  if (req.method === "POST") {
    const f = await req.formData(), m = p.match(/^\/admin\/(add|toggle|del|price|verify)(?:\/(\d+))?$/);
    if (!m) return new Response("?", { status: 404 });
    const [, act, id] = m;
    try {
      if (act === "add") {
        const price = money(f.get("price")), old = money(f.get("old_price")), url = (f.get("url") || "").trim(), img = (f.get("image") || "").trim();
        if (!f.get("title") || !price || !https(url) || (img && !https(img))) return page("Erro", `<div class="box">Confira título, preço e links (precisam começar com https://).</div><a class="btn" href="/admin">Voltar</a>`);
        const ex = f.get("expires_at") ? f.get("expires_at").replace("T", " ") + ":00" : null;
        await env.DB.prepare("INSERT INTO offers(title,platform,category,image,url,price,old_price,coupon,coupon_rules,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?)")
          .bind(f.get("title").trim(), f.get("platform"), f.get("category"), img || null, url, price, old, (f.get("coupon") || "").trim() || null, (f.get("coupon_rules") || "").trim() || null, ex).run();
      } else if (act === "toggle") await env.DB.prepare("UPDATE offers SET active=1-active WHERE id=?").bind(id).run();
      else if (act === "del") await env.DB.prepare("DELETE FROM offers WHERE id=?").bind(id).run();
      else if (act === "verify") await env.DB.prepare("UPDATE offers SET verified_at=CURRENT_TIMESTAMP WHERE id=?").bind(id).run();
      else if (act === "price") {
        const price = money(f.get("price")); if (price) await env.DB.prepare("UPDATE offers SET price=?,old_price=?,verified_at=CURRENT_TIMESTAMP WHERE id=?").bind(price, money(f.get("old_price")), id).run();
      }
    } catch (err) {
      return page("Erro", `<div class="box">Não foi possível salvar. Essa oferta (mesmo link) já pode estar cadastrada.</div><a class="btn" href="/admin">Voltar</a>`);
    }
    return redir("/admin");
  }

  const { results } = await env.DB.prepare("SELECT * FROM offers ORDER BY created_at DESC LIMIT 100").all();
  const tot = results.reduce((s, o) => s + o.clicks, 0);
  const row = o => `<div class="box"><b>${e(o.title)}</b><br><small>${e(o.platform)} · ${brl(o.price)} · ${o.clicks} cliques · ${o.active ? "ATIVA" : "INATIVA"}${o.expires_at ? " · expira " + e(o.expires_at.slice(0, 16)) : ""}</small>
<form method="post" action="/admin/price/${o.id}"><input name="price" placeholder="Novo preço" inputmode="decimal"><input name="old_price" placeholder="Preço anterior (opcional)" inputmode="decimal"><button class="btn g">Atualizar preço</button></form>
<form method="post" action="/admin/verify/${o.id}"><button class="btn gr">Marcar como verificada agora</button></form>
<form method="post" action="/admin/toggle/${o.id}"><button class="btn gr">${o.active ? "Desativar" : "Ativar"}</button></form>
<form method="post" action="/admin/del/${o.id}" onsubmit="return confirm('Excluir?')"><button class="btn">Excluir</button></form></div>`;
  return page("Admin", `<h2>Painel</h2><div class="box">${results.length} ofertas · ${tot} cliques nos links de afiliado</div>
<form class="box" method="post" action="/admin/add"><h3>Nova oferta</h3>
<input name="title" placeholder="Nome do produto" required><select name="platform">${opts(PLATS)}</select><select name="category">${opts(CATS)}</select>
<input name="url" placeholder="Link de afiliado (https://...)" type="url" required><input name="image" placeholder="Link da imagem (https://...)" type="url">
<input name="price" placeholder="Preço atual (ex: 149,90)" inputmode="decimal" required><input name="old_price" placeholder="Preço anterior verificável (opcional)" inputmode="decimal">
<input name="coupon" placeholder="Cupom (opcional)"><input name="coupon_rules" placeholder="Regras do cupom"><label><small>Expira em (opcional)</small><input name="expires_at" type="datetime-local"></label>
<button class="btn g">Publicar</button></form>${results.map(row).join("")}<a class="btn gr" href="/">Ver site</a>`);
}

export default {
  async fetch(req, env) {
    await init(env.DB);
    const u = new URL(req.url), p = u.pathname;
    if (p === "/") return home(u, env);
    if (p.startsWith("/go/")) return go(p.slice(4), env);
    if (p.startsWith("/admin")) return admin(req, u, env);
    if (p === "/transparencia") return page("Transparência", `<h1>Transparência</h1><p>O Radar de Promoções divulga ofertas e cupons de lojas parceiras (Mercado Livre, Shopee e TikTok Shop). Alguns links são de afiliado: se você comprar por eles, podemos receber uma comissão, sem custo adicional para você.</p><p>Só mostramos preço anterior quando é verificável e indicamos a data da última verificação. Preços e cupons podem mudar a qualquer momento.</p>`);
    return new Response("Página não encontrada", { status: 404 });
  },
  async scheduled(_, env) {
    await init(env.DB);
    await env.DB.prepare("UPDATE offers SET active=0 WHERE active=1 AND expires_at IS NOT NULL AND expires_at<datetime('now','-3 hours')").run();
  },
};
