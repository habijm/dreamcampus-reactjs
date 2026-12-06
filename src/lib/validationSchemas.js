import { z } from 'zod'
import { isSafeUrl } from '@/lib/security'

const currentYear = new Date().getFullYear()

export const campusSchema = z.object({
  name: z.string().trim().min(3, 'Nama kampus minimal 3 karakter').max(150, 'Nama kampus maksimal 150 karakter'),
  short_name: z.string().trim().max(30, 'Singkatan maksimal 30 karakter').optional().default(''),
  location: z.string().trim().min(2, 'Kota/lokasi wajib diisi').max(100, 'Kota/lokasi maksimal 100 karakter'),
  province: z.string().trim().min(1, 'Provinsi wajib dipilih').max(100, 'Provinsi maksimal 100 karakter'),
  type: z.enum(['Negeri', 'Swasta'], { errorMap: () => ({ message: 'Jenis kampus harus Negeri atau Swasta' }) }),
  accreditation: z.string().trim().min(1, 'Akreditasi wajib dipilih').max(30, 'Akreditasi tidak valid'),
  min_tuition: z.number({ invalid_type_error: 'Biaya minimum harus berupa angka' }).min(0, 'Biaya kuliah tidak boleh negatif'),
  max_tuition: z.number({ invalid_type_error: 'Biaya maksimum harus berupa angka' }).min(0, 'Biaya kuliah tidak boleh negatif'),
  established_year: z
    .number({ invalid_type_error: 'Tahun berdiri harus berupa angka' })
    .int('Tahun berdiri harus bilangan bulat')
    .min(1900, 'Tahun berdiri minimal 1900')
    .max(currentYear, `Tahun berdiri tidak boleh melebihi ${currentYear}`)
    .nullable()
    .optional(),
  student_count: z
    .number({ invalid_type_error: 'Jumlah mahasiswa harus berupa angka' })
    .int('Jumlah mahasiswa harus bilangan bulat')
    .min(0, 'Jumlah mahasiswa tidak boleh negatif')
    .nullable()
    .optional(),
  website: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(val => !val || isSafeUrl(val), {
      message: 'Format URL website tidak valid (gunakan https://...)',
    }),
  description: z.string().trim().max(1000, 'Deskripsi maksimal 1000 karakter').optional().default(''),
  it_focus: z.array(z.string()).optional().default([]),
  featured: z.boolean().optional().default(false),
  logo_url: z.string().optional().default(''),
}).refine(data => data.max_tuition === 0 || data.max_tuition >= data.min_tuition, {
  message: 'Biaya maksimum harus lebih besar atau sama dengan biaya minimum',
  path: ['max_tuition'],
})

export const majorSchema = z.object({
  campus_id: z.string().trim().min(1, 'Kampus wajib dipilih'),
  name: z.string().trim().min(2, 'Nama jurusan minimal 2 karakter').max(150, 'Nama jurusan maksimal 150 karakter'),
  degree: z.enum(['D3', 'S1', 'S2', 'S3'], {
    errorMap: () => ({ message: 'Jenjang harus D3, S1, S2, atau S3' }),
  }),
  accreditation: z.string().trim().min(1, 'Akreditasi wajib dipilih').max(30, 'Akreditasi tidak valid'),
  tuition_per_semester: z
    .number({ invalid_type_error: 'Biaya per semester harus berupa angka' })
    .min(0, 'Biaya tidak boleh negatif')
    .nullable()
    .optional(),
  it_fields: z.array(z.string()).optional().default([]),
})

export const adSchema = z.object({
  id: z.string().optional().default(''),
  title: z.string().trim().min(3, 'Judul iklan minimal 3 karakter').max(120, 'Judul iklan maksimal 120 karakter'),
  description: z.string().trim().max(300, 'Deskripsi iklan maksimal 300 karakter').optional().default(''),
  url: z
    .string()
    .trim()
    .min(1, 'URL tujuan iklan wajib diisi')
    .refine(val => isSafeUrl(val), {
      message: 'URL iklan tidak valid (gunakan https://...)',
    }),
  cta: z.string().trim().min(1, 'Teks tombol CTA wajib diisi').max(40, 'Teks CTA maksimal 40 karakter'),
  type: z.enum(['banner', 'card', 'inline'], {
    errorMap: () => ({ message: 'Tipe iklan tidak valid' }),
  }),
  position: z.string().trim().min(1, 'Posisi iklan wajib dipilih'),
  color: z.string().trim().min(1, 'Warna iklan wajib dipilih'),
  active: z.boolean().optional().default(true),
})

export const notificationSchema = z.object({
  id: z.string().optional().default(''),
  title: z.string().trim().min(3, 'Judul notifikasi minimal 3 karakter').max(120, 'Judul notifikasi maksimal 120 karakter'),
  message: z.string().trim().min(3, 'Pesan notifikasi minimal 3 karakter').max(500, 'Pesan notifikasi maksimal 500 karakter'),
  type: z.enum(['info', 'success', 'warning'], {
    errorMap: () => ({ message: 'Tipe notifikasi tidak valid' }),
  }),
  position: z.string().trim().min(1, 'Posisi notifikasi wajib dipilih'),
  active: z.boolean().optional().default(true),
  dismissable: z.boolean().optional().default(true),
  link: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(val => !val || isSafeUrl(val, { allowRelative: true }), {
      message: 'Link notifikasi harus berupa URL https:// atau path relatif diawali /',
    }),
  linkText: z.string().trim().max(60, 'Teks link maksimal 60 karakter').optional().default(''),
})
