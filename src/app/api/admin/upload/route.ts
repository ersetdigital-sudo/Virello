import { requireAdmin } from '../../../../lib/adminAuth';
import { MAX_IMAGE_BYTES, sniffImageType, uploadImage } from '../../../../lib/storage';
import { json, jsonNoStore, unauthorized } from '../../_lib/http';

export const runtime = 'nodejs';

/**
 * POST /api/admin/upload — unggah gambar admin ke Supabase Storage (bucket `images`).
 * Body: multipart/form-data { file, folder? }. Balasan: { url }.
 *
 * Service key hanya hidup di server. Gambar lama dihapus oleh API simpan
 * (produk/pengaturan) setelah perubahan berhasil disimpan, bukan di sini.
 */

const FOLDER_PATTERN = /^[a-z0-9-]{1,32}$/;

export async function POST(req: Request): Promise<Response> {
  try {
    if (!(await requireAdmin())) return unauthorized();

    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    if (!(file instanceof File)) return json({ error: 'File tidak ditemukan' }, 400);
    if (file.size === 0) return json({ error: 'File kosong' }, 400);
    if (file.size > MAX_IMAGE_BYTES) return json({ error: 'Ukuran gambar maksimal 2MB' }, 413);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = sniffImageType(bytes);
    if (!mime) return json({ error: 'Format harus JPG, PNG, atau WebP' }, 415);

    const rawFolder = form?.get('folder');
    const folder =
      typeof rawFolder === 'string' && FOLDER_PATTERN.test(rawFolder) ? rawFolder : 'umum';

    const url = await uploadImage(bytes, mime, folder);
    return jsonNoStore({ url });
  } catch (error) {
    console.error('POST /api/admin/upload failed:', error);
    return json({ error: 'Gagal menyimpan gambar ke Supabase Storage' }, 502);
  }
}
