import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
mkdirSync("public/samples", { recursive: true });
const art: Record<string, string> = {
  daikin:
    '<rect x="60" y="85" width="320" height="105" rx="18" fill="url(#white)" stroke="#bfcac9"/><path d="M76 156h288v17H76z" fill="#c7d3d3"/><path d="M80 161h280M80 167h280" stroke="#f7ffff"/><text x="85" y="119" font-size="13" fill="#455763">DAIKIN</text><circle cx="351" cy="126" r="3" fill="#3aaea0"/><path d="M125 204q-12 22 0 39m65-39q-12 22 0 39m65-39q-12 22 0 39m65-39q-12 22 0 39" stroke="#b0d2ce" fill="none" stroke-width="3"/>',
  lg: '<rect x="130" y="34" width="180" height="228" rx="12" fill="url(#white)" stroke="#bcc6cb"/><rect x="138" y="44" width="164" height="39" rx="4" fill="#ecf0f2"/><rect x="148" y="51" width="48" height="17" rx="2" fill="#d3dbdd"/><circle cx="223" cy="61" r="12" fill="#b8c0c5"/><rect x="252" y="51" width="37" height="17" rx="3" fill="#263b45"/><circle cx="220" cy="164" r="65" fill="#aebdc5"/><circle cx="220" cy="164" r="55" fill="#223a48"/><circle cx="220" cy="164" r="44" fill="#385663"/><path d="M190 147q40-27 62 0" fill="none" stroke="#829ea5" stroke-width="6"/><rect x="150" y="239" width="35" height="9" rx="3" fill="#d1dbdf"/>',
  kent: '<rect x="146" y="40" width="148" height="213" rx="25" fill="url(#white)" stroke="#c3d2d8"/><path d="M151 137h138v83q0 28-28 28h-82q-28 0-28-28z" fill="#b1d2e0" opacity=".8"/><path d="M164 142v68m18-68v68m19-68v68m19-68v68m19-68v68m19-68v68m17-68v68" stroke="#82afc4" stroke-width="3"/><text x="184" y="83" font-size="24" fill="#205a96" font-weight="bold">KENT</text><text x="179" y="105" font-size="11" fill="#566d84">GRAND PLUS</text><rect x="211" y="225" width="18" height="36" rx="4" fill="#f8ffff" stroke="#9cb2bf"/>',
  sony: '<rect x="48" y="48" width="344" height="198" rx="7" fill="#162b37"/><rect x="56" y="56" width="328" height="180" fill="#6d8e8d"/><path d="M56 170l97-100 92 94 58-72 81 80v64H56z" fill="#b4c8bc"/><path d="M56 214l105-95 89 104 76-85 58 74v24H56z" fill="#527e73"/><path d="M171 247l-14 20m112-20l14 20" stroke="#334d50" stroke-width="8"/><circle cx="320" cy="93" r="19" fill="#f1e5bf"/>',
  bosch:
    '<rect x="127" y="31" width="186" height="235" rx="9" fill="url(#steel)" stroke="#a5b1b7"/><rect x="134" y="40" width="172" height="34" rx="3" fill="#bdc8cc"/><rect x="191" y="48" width="62" height="15" rx="2" fill="#273f49"/><circle cx="282" cy="55" r="7" fill="#e0e7e9"/><rect x="160" y="86" width="120" height="9" rx="4" fill="#809199"/><path d="M135 238h170" stroke="#82969f"/><text x="146" y="61" font-size="9" fill="#924a48">BOSCH</text>',
  apple:
    '<rect x="84" y="47" width="272" height="175" rx="10" fill="#52616b"/><rect x="93" y="56" width="254" height="155" rx="3" fill="#bdabc9"/><path d="M93 188q80-180 162-60t92-40v123H93z" fill="#9f8ab1"/><path d="M93 210q150-110 254-3v4H93z" fill="#66587e"/><path d="M84 221h272l36 27q2 10-20 10H68q-20 0-20-10z" fill="url(#steel)"/><path d="M192 224h56l7 8h-70z" fill="#9ba6af"/>',
};
const names: Record<string, string> = {
  daikin: "Daikin Split AC",
  lg: "LG Washing Machine",
  kent: "Kent Grand Plus",
  sony: "Sony Bravia OLED",
  bosch: "Bosch Dishwasher",
  apple: "Apple MacBook Pro",
};
for (const [id, shapes] of Object.entries(art)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="300" viewBox="0 0 440 300"><defs><linearGradient id="white" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#dfe6e9"/></linearGradient><linearGradient id="steel" x2="1" y2="1"><stop stop-color="#e1e7eb"/><stop offset=".5" stop-color="#c3cdd3"/><stop offset="1" stop-color="#a9b8c1"/></linearGradient></defs><ellipse cx="220" cy="272" rx="132" ry="11" fill="#203d43" opacity=".08"/>${shapes}</svg>`;
  writeFileSync(`public/samples/${id}.svg`, svg);
  writeFileSync(
    `public/samples/${id}-invoice.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="800" height="1000" fill="white"/><g font-family="Arial" fill="#18343e"><text x="60" y="90" font-size="35" font-weight="bold">VAULTKEEP SAMPLE INVOICE</text><text x="60" y="145" font-size="22">Illustrative demo document - not a tax invoice</text><path d="M60 180h680" stroke="#a9babb"/><text x="60" y="250" font-size="28">${names[id]}</text><text x="60" y="310" font-size="20">Retailer: Demo Electronics, Hyderabad</text><text x="60" y="360" font-size="20">Customer: Alex Morgan</text><text x="60" y="410" font-size="20">Quantity: 1 unit</text><text x="60" y="500" font-size="20">Purchase details are stored in the appliance record.</text><text x="60" y="560" font-size="20">Upload your original invoice to replace this sample.</text><path d="M60 620h680" stroke="#a9babb"/><text x="60" y="900" font-size="18" fill="#78908f">SAMPLE DOCUMENT / FOR PRODUCT DEMONSTRATION ONLY</text></g></svg>`,
  );
  writeFileSync(
    `public/samples/${id}-serial.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="800" height="400" rx="15" fill="#fff"/><rect x="25" y="25" width="750" height="350" rx="8" fill="none" stroke="#26404d" stroke-width="3"/><g font-family="monospace" fill="#142932"><text x="60" y="90" font-size="29">${names[id]}</text><text x="60" y="140" font-size="22">SAMPLE SERIAL LABEL</text><text x="60" y="185" font-size="22">S/N: DEMO-${id.toUpperCase()}-2026</text></g>${Array.from({ length: 65 }, (_, i) => `<rect x="${60 + i * 10}" y="220" width="${(i % 3) + 2}" height="85" fill="#142932"/>`).join("")}<text x="60" y="345" font-family="Arial" font-size="16">Illustrative label. Replace with your serial sticker photo.</text></svg>`,
  );
}
const icon =
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="112" fill="#123a38"/><path d="M256 95l132 51v110q0 97-132 161-132-64-132-161V146z" fill="#b6e9d4"/><path d="M196 251l42 42 83-89" fill="none" stroke="#123a38" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/></svg>';
writeFileSync("public/icon.svg", icon);
async function icons() {
  for (const size of [192, 512])
    await sharp(Buffer.from(icon))
      .resize(size, size)
      .png()
      .toFile(`public/icon-${size}.png`);
}
icons();
