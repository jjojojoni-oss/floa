import type { ComponentType } from 'react';

/** Isi kado. Bentuknya sama untuk semua template supaya editor & checkout tetap sederhana. */
export type GiftData = {
  /** nama penerima */
  to: string;
  /** nama pengirim */
  from: string;
  /** ucapan singkat / judul */
  title: string;
  /** surat / pesan panjang */
  message: string;
  /** kalimat-kalimat pendek (arti per template: per bunga, per lilin, per foto, …) */
  notes: string[];
  /** URL foto */
  photos: string[];
  /** cerita singkat per foto, sejajar dengan `photos` (opsional; tampil di bagian kenangan surat penutup) */
  captions?: string[];
  /** pertanyaan penutup di akhir surat + dua pilihan jawaban (opsional, semua template) */
  ask?: GiftAsk | null;
  /** lagu latar dari Spotify (opsional, berlaku untuk semua template) */
  music?: GiftMusic | null;
  /** kalimat pembuka yang tampil pelan-pelan sebelum template dimulai (opsional, semua template) */
  intro?: string;
  /** tanggal penting, format YYYY-MM-DD (mis. tanggal jadian). Hanya untuk template yang punya kolom 'date'. */
  date?: string;
};

export type GiftAsk = {
  /** pertanyaannya */
  q: string;
  /** pilihan jawaban pertama (yang "iya"); kosong = teks bawaan */
  a: string;
  /** pilihan jawaban kedua (yang "butuh waktu"); kosong = teks bawaan */
  b: string;
};

export type MusicKind = 'track' | 'album' | 'playlist' | 'episode';

export type GiftMusic = {
  provider: 'spotify';
  type: MusicKind;
  /** ID Spotify (22 karakter) */
  id: string;
  /** judul untuk ditampilkan di editor, kalau berhasil dibaca */
  title?: string;
  /** true (bawaan) = mulai sendiri pada ketukan pertama penerima; false = penerima menekan tombol musik */
  autoplay?: boolean;
};

/**
 * live    = dibuka penerima di floa.site/slug
 * demo    = contoh di katalog
 * preview = pratinjau di editor
 */
export type TemplateMode = 'live' | 'demo' | 'preview';

export type TemplateProps = {
  data: GiftData;
  mode: TemplateMode;
};

export type OccasionId = 'ultah' | 'anniv' | 'nembak' | 'maaf' | 'kangen' | 'sahabat' | 'ortu' | 'wisuda' | 'akhirtahun';

export type TextField = {
  key: 'to' | 'from' | 'title' | 'message';
  label: string;
  hint?: string;
  placeholder?: string;
  max: number;
  multiline?: boolean;
};

export type NotesField = {
  key: 'notes';
  label: string;
  hint?: string;
  /** jumlah minimal & maksimal baris */
  min: number;
  count: number;
  /** maksimal karakter per baris */
  max: number;
  placeholder?: string;
};

export type PhotosField = {
  key: 'photos';
  label: string;
  hint?: string;
  count: number;
  /**
   * false = template ini sudah memasangkan tiap foto dengan catatannya sendiri (notes), jadi editor
   * tidak menampilkan kolom "cerita di balik foto". Bawaan: ditampilkan.
   */
  captions?: boolean;
};

export type DateField = {
  key: 'date';
  label: string;
  hint?: string;
};

export type FieldSpec = TextField | NotesField | PhotosField | DateField;

export type TemplateMeta = {
  id: string;
  name: string;
  /** satu kalimat yang menjual */
  tagline: string;
  /** cara mainnya, 2–3 langkah pendek */
  steps: string[];
  occasions: OccasionId[];
  /** warna dunia template: dipakai kartu katalog, backdrop, loading */
  palette: { bg: string; ink: string; accent: string };
  fields: FieldSpec[];
  /** isi contoh: dipakai demo dan jadi isian awal editor */
  sample: GiftData;
  /**
   * Terjemahan Bahasa Melayu & English. Teks di atas (name, tagline, steps, label kolom, sample) adalah Bahasa Indonesia.
   * Pakai localizeMeta() di registry untuk mendapatkan meta dalam bahasa tertentu.
   */
  i18n: Record<'ms' | 'en', MetaText>;
};

/** Teks meta yang diterjemahkan. `fields` hanya berisi label/hint/placeholder; batas & jumlah tetap dari meta utama. */
export type MetaText = {
  name: string;
  tagline: string;
  steps: string[];
  fields: Partial<Record<FieldSpec['key'], { label?: string; hint?: string; placeholder?: string }>>;
  /** isi contoh dalam bahasa ini (nama, pesan, catatan). Foto boleh sama dengan versi Indonesia. */
  sample: GiftData;
};

export type TemplateComponent = ComponentType<TemplateProps>;
