// Client-side (not backend) helpers for moving a diagram's own text content
// to/from the user's own machine — a plain browser download (Save XML/SVG)
// and reading a locally picked/dropped .xsld/.svg file's own text (Load from
// file, drag-and-drop) — kept separate from lib/api.ts since neither one
// talks to the backend at all.

/** Triggers a browser download of `content` as a file named `filename`,
 * without navigating away from the app. */
export function downloadText(filename: string, content: string, mimeType: string): void {
  downloadBlob(filename, new Blob([content], { type: mimeType }))
}

/** downloadText for binary content. */
export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** Which importable format a picked/dropped file is, by extension: a
 * diagram's own source .xsld, or an xsde2svg-style rendered .svg to
 * reconstruct a diagram from (see the backend's POST /api/import/svg), or a
 * Modus .xsde converted by xsde2svg first (POST /api/import/xsde), or a CIM model: a zip of CGMES profiles or one
 * RDF/XML document (POST /api/import/cim), or a PSCAD case (POST /api/import/pscx).
 * null for anything else. */
export type DiagramFileKind = 'xsld' | 'svg' | 'xsde' | 'cim' | 'pscx'

export function diagramFileKind(filename: string): DiagramFileKind | null {
  if (/\.xsld$/i.test(filename)) return 'xsld'
  if (/\.svg$/i.test(filename)) return 'svg'
  if (/\.xsde$/i.test(filename)) return 'xsde'
  if (/\.(zip|xml|rdf)$/i.test(filename)) return 'cim'
  if (/\.pscx$/i.test(filename)) return 'pscx'
  return null
}

/** Strips a trailing ".xsld"/".svg"/".xsde" (case-insensitive) from a picked/dropped
 * file's own name, for use as the diagram's own name. */
export function stripDiagramExtension(filename: string): string {
  return filename.replace(/\.(xsld|svg|xsde|pscx|zip|xml|rdf)$/i, '')
}

/** Says a zip lists a .pscx case, by the names in its central directory (nothing is unpacked). It only chooses the
 * importer: the server reads the zip itself. */
export function zipHasPscadCase(bytes: ArrayBuffer): boolean {
  const view = new DataView(bytes)
  const END = 0x06054b50
  const ENTRY = 0x02014b50
  // The end record is followed only by a comment of up to 65535 bytes.
  for (let end = view.byteLength - 22; end >= Math.max(0, view.byteLength - 22 - 0xffff); end--) {
    if (view.getUint32(end, true) !== END) continue
    let at = view.getUint32(end + 16, true)
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      if (at + 46 > view.byteLength || view.getUint32(at, true) !== ENTRY) return false
      const length = view.getUint16(at + 28, true)
      const name = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + length))
      const base = name.slice(name.lastIndexOf('/') + 1)
      if (/\.pscx$/i.test(base) && !base.startsWith('.') && !name.startsWith('__MACOSX/')) return true
      at += 46 + length + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
    }
    return false
  }
  return false
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('file read failed'))
    reader.readAsText(file)
  })
}


