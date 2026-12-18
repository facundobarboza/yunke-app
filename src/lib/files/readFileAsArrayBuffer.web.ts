// Web: the image picker returns a blob: or data: URI that fetch can read directly.
export async function readFileAsArrayBuffer(uri: string): Promise<ArrayBuffer> {
  const response = await fetch(uri);
  if (!response.ok) throw new Error(`Could not read the selected file (${response.status})`);
  return response.arrayBuffer();
}
