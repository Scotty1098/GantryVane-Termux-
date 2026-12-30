function escapeXml(value) {
  return String(value || "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;"
  }[ch]));
}

function blueprintSvg(project) {
  const width = Number(project.width) || 40;
  const depth = Number(project.depth) || 30;
  const height = Number(project.height) || 20;
  const title = escapeXml(project.title || "Untitled project");
  const author = escapeXml(project.author || "builder");
  const date = escapeXml(project.date || new Date().toISOString().slice(0, 10));
  const scale = 3;
  const frontW = width * scale;
  const frontH = height * scale;
  const topH = depth * scale;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="640" viewBox="0 0 900 640">
  <rect width="900" height="640" fill="#f7f4ec"/>
  <text x="24" y="32" font-size="18" font-family="sans-serif">Blueprint · ${title}</text>
  <text x="24" y="52" font-size="12" font-family="sans-serif">Units: mm · Tolerance: ±0.4 mm · Scale 1:1 drawing units shown at 3 px/mm</text>
  <g transform="translate(40,80)">
    <text x="0" y="-8" font-size="12">Front</text>
    <rect x="0" y="0" width="${frontW}" height="${frontH}" fill="none" stroke="#1b3a4b" stroke-width="2"/>
    <text x="${frontW / 2}" y="${frontH + 16}" text-anchor="middle" font-size="11">${width} mm</text>
    <text x="-8" y="${frontH / 2}" text-anchor="end" font-size="11">${height} mm</text>
  </g>
  <g transform="translate(280,80)">
    <text x="0" y="-8" font-size="12">Top</text>
    <rect x="0" y="0" width="${frontW}" height="${topH}" fill="none" stroke="#1b3a4b" stroke-width="2"/>
    <text x="${frontW / 2}" y="${topH + 16}" text-anchor="middle" font-size="11">${width} mm</text>
    <text x="-8" y="${topH / 2}" text-anchor="end" font-size="11">${depth} mm</text>
  </g>
  <g transform="translate(520,80)">
    <text x="0" y="-8" font-size="12">Side</text>
    <rect x="0" y="0" width="${depth * scale}" height="${frontH}" fill="none" stroke="#1b3a4b" stroke-width="2"/>
    <text x="${(depth * scale) / 2}" y="${frontH + 16}" text-anchor="middle" font-size="11">${depth} mm</text>
  </g>
  <g transform="translate(40,280)">
    <text x="0" y="-8" font-size="12">Isometric</text>
    <polygon points="40,80 140,40 240,80 140,120" fill="#d9e6ef" stroke="#1b3a4b"/>
    <polygon points="40,80 140,120 140,190 40,150" fill="#c5d5e2" stroke="#1b3a4b"/>
    <polygon points="140,120 240,80 240,150 140,190" fill="#b7c9d8" stroke="#1b3a4b"/>
  </g>
  <g transform="translate(320,280)">
    <text x="0" y="-8" font-size="12">Exploded assembly</text>
    <rect x="20" y="20" width="120" height="24" fill="none" stroke="#1b3a4b"/>
    <rect x="20" y="70" width="120" height="40" fill="none" stroke="#1b3a4b"/>
    <rect x="20" y="136" width="120" height="16" fill="none" stroke="#1b3a4b"/>
    <text x="150" y="36" font-size="11">Lid</text>
    <text x="150" y="94" font-size="11">Body</text>
    <text x="150" y="150" font-size="11">Base</text>
  </g>
  <g transform="translate(560,280)">
    <text x="0" y="0" font-size="12">Parts list</text>
    <text x="0" y="22" font-size="11">1 Body ${width} x ${depth} x ${height} mm</text>
    <text x="0" y="40" font-size="11">2 Fasteners, generic M3</text>
    <text x="0" y="58" font-size="11">Notes: review before printing. No autonomous start.</text>
  </g>
  <rect x="24" y="540" width="852" height="76" fill="none" stroke="#1b3a4b"/>
  <text x="36" y="564" font-size="12">Title: ${title}</text>
  <text x="36" y="584" font-size="12">Author: ${author} · Rev A · ${date} · Scale 1:1</text>
  <text x="36" y="604" font-size="12">Educational maker drawing. Not a certified engineering release.</text>
</svg>`;
}

function boxStl(project) {
  const w = (Number(project.width) || 40) / 2;
  const d = (Number(project.depth) || 30) / 2;
  const h = Number(project.height) || 20;
  const v = [
    [-w, -d, 0], [w, -d, 0], [w, d, 0], [-w, d, 0],
    [-w, -d, h], [w, -d, h], [w, d, h], [-w, d, h]
  ];
  const faces = [
    [0, 1, 2], [0, 2, 3],
    [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1],
    [1, 5, 6], [1, 6, 2],
    [2, 6, 7], [2, 7, 3],
    [3, 7, 4], [3, 4, 0]
  ];
  const lines = ["solid gantry_part"];
  for (const face of faces) {
    lines.push("  facet normal 0 0 0");
    lines.push("    outer loop");
    for (const index of face) {
      lines.push(`      vertex ${v[index][0]} ${v[index][1]} ${v[index][2]}`);
    }
    lines.push("    endloop");
    lines.push("  endfacet");
  }
  lines.push("endsolid gantry_part");
  return lines.join("\n");
}

module.exports = { blueprintSvg, boxStl };
