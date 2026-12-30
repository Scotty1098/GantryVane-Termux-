const dns = require("dns").promises;
const net = require("net");

const USER_AGENT = "GANTRY-Personal-AI/1.2 (educational research; https://gantryvane-termux.onrender.com)";
const MAX_BYTES = 200000;

function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === "127.0.0.1" || ip === "::1" || ip === "0.0.0.0") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) return true;
  return false;
}

async function assertPublicUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only http and https are allowed.");
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host === "metadata.google.internal") {
    throw new Error("Private hosts are blocked.");
  }
  if (net.isIP(host) && isPrivateIp(host)) throw new Error("Private addresses are blocked.");
  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some(record => isPrivateIp(record.address))) {
    throw new Error("Private addresses are blocked.");
  }
  return url;
}

async function fetchPublic(raw) {
  const url = await assertPublicUrl(raw);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json, text/plain, text/html" },
      signal: controller.signal,
      redirect: "follow"
    });
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_BYTES) throw new Error("Page is larger than the research size cap.");
    return { url: url.toString(), status: response.status, text: buffer.toString("utf8") };
  } finally {
    clearTimeout(timer);
  }
}

async function wikipediaSearch(query) {
  const q = encodeURIComponent(String(query || "").slice(0, 120));
  const search = await fetchPublic(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=3&format=json`);
  const data = JSON.parse(search.text);
  const hits = data.query && data.query.search ? data.query.search : [];
  const results = [];
  for (const hit of hits.slice(0, 2)) {
    const title = encodeURIComponent(hit.title);
    const summary = await fetchPublic(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`);
    const page = JSON.parse(summary.text);
    results.push({
      title: page.title || hit.title,
      snippet: String(page.extract || hit.snippet || "").replace(/<[^>]+>/g, "").slice(0, 500),
      url: page.content_urls && page.content_urls.desktop ? page.content_urls.desktop.page : `https://en.wikipedia.org/wiki/${title}`
    });
  }
  return results;
}

async function wikidataSearch(query) {
  const q = encodeURIComponent(String(query || "").slice(0, 120));
  const result = await fetchPublic(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${q}&language=en&limit=3&format=json`);
  const data = JSON.parse(result.text);
  return (data.search || []).map(item => ({
    title: item.label || item.id,
    snippet: item.description || "",
    url: `https://www.wikidata.org/wiki/${item.id}`
  }));
}

module.exports = { assertPublicUrl, fetchPublic, wikipediaSearch, wikidataSearch, isPrivateIp };
