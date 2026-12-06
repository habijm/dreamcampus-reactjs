import { sanitizeText, isSafeUrl, sanitizeUrl } from '@/lib/security'
import {
  campusSchema,
  majorSchema,
  adSchema,
  notificationSchema,
} from '@/lib/validationSchemas'

describe('security.js', () => {
  describe('sanitizeText', () => {
    test('trims, removes control characters, and caps length without HTML entity encoding', () => {
      expect(sanitizeText('  <b>Institut</b> & "Kampus"  ')).toBe('<b>Institut</b> & "Kampus"')
      expect(sanitizeText('abc\x00\x07\x1Fdef')).toBe('abcdef')
      expect(sanitizeText('abcdefghij', 5)).toBe('abcde')
      expect(sanitizeText(null)).toBe('')
    })
  })

  describe('isSafeUrl & sanitizeUrl', () => {
    test('allows https URLs', () => {
      expect(isSafeUrl('https://dreamcampus.id/kampus')).toBe(true)
      expect(sanitizeUrl('  https://dreamcampus.id  ')).toBe('https://dreamcampus.id')
    })

    test('blocks http URLs in production mode unless allowHttp is true', () => {
      expect(isSafeUrl('http://example.com')).toBe(false)
      expect(sanitizeUrl('http://example.com')).toBe('#')
      expect(isSafeUrl('http://localhost:5173', { allowHttp: true })).toBe(true)
    })

    test('blocks javascript:, data:, vbscript:, and protocol-relative // URLs', () => {
      expect(isSafeUrl('javascript:alert(1)')).toBe(false)
      expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
      expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false)
      expect(isSafeUrl('//evil.example/path', { allowRelative: true })).toBe(false)
      expect(sanitizeUrl('javascript:alert(1)')).toBe('#')
    })

    test('allows single-slash relative paths only when allowRelative is true', () => {
      expect(isSafeUrl('/kampus')).toBe(false)
      expect(isSafeUrl('/kampus', { allowRelative: true })).toBe(true)
      expect(sanitizeUrl('/kampus', { allowRelative: true })).toBe('/kampus')
    })
  })
})

describe('validationSchemas.js (Zod)', () => {
  test('campusSchema validates valid campus and rejects invalid URL or tuition', () => {
    const valid = campusSchema.safeParse({
      name: 'Institut Teknologi Bandung',
      short_name: 'ITB',
      location: 'Bandung',
      province: 'Jawa Barat',
      type: 'Negeri',
      accreditation: 'Unggul',
      min_tuition: 500000,
      max_tuition: 12500000,
      established_year: 1920,
      student_count: 25000,
      website: 'https://www.itb.ac.id',
      description: 'Kampus teknik tertua di Indonesia',
      it_focus: ['AI'],
      featured: true,
    })
    expect(valid.success).toBe(true)

    const badUrl = campusSchema.safeParse({
      name: 'Kampus Uji',
      location: 'Jakarta',
      province: 'DKI Jakarta',
      type: 'Swasta',
      accreditation: 'A',
      min_tuition: 5000000,
      max_tuition: 2000000,
      website: 'javascript:alert(1)',
    })
    expect(badUrl.success).toBe(false)
  })

  test('majorSchema validates degree enum and required fields', () => {
    expect(
      majorSchema.safeParse({
        campus_id: 'campus-1',
        name: 'Teknik Informatika',
        degree: 'S1',
        accreditation: 'Unggul',
        tuition_per_semester: 8000000,
        it_fields: ['AI'],
      }).success
    ).toBe(true)

    expect(
      majorSchema.safeParse({
        campus_id: '',
        name: 'A',
        degree: 'S4',
        accreditation: 'A',
      }).success
    ).toBe(false)
  })

  test('adSchema requires valid https URL', () => {
    expect(
      adSchema.safeParse({
        title: 'Beasiswa IT 2026',
        description: 'Daftar sekarang',
        url: 'https://example.com/beasiswa',
        cta: 'Daftar',
        type: 'banner',
        position: 'all',
        color: 'blue',
        active: true,
      }).success
    ).toBe(true)

    expect(
      adSchema.safeParse({
        title: 'Iklan Jahat',
        url: 'javascript:alert(1)',
        cta: 'Klik',
        type: 'banner',
        position: 'all',
        color: 'blue',
      }).success
    ).toBe(false)
  })

  test('notificationSchema allows relative link /... and rejects // or javascript:', () => {
    expect(
      notificationSchema.safeParse({
        title: 'Info Kampus',
        message: 'Data kampus telah diperbarui',
        type: 'info',
        position: 'all',
        link: '/kampus',
        linkText: 'Lihat',
      }).success
    ).toBe(true)

    expect(
      notificationSchema.safeParse({
        title: 'Info Jahat',
        message: 'Klik tautan ini',
        type: 'info',
        position: 'all',
        link: '//evil.com',
      }).success
    ).toBe(false)
  })
})
