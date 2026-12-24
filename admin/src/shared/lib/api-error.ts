export async function readError(response: Response) {
  try {
    const body = await response.json();
    return Array.isArray(body.message) ? body.message.join(", ") : body.message ?? "Terjadi kesalahan.";
  } catch {
    return "Terjadi kesalahan pada server.";
  }
}
