import type { TemplateMeta } from '../types';

/** foto ke-k menemani penghargaan ke-k: momen terbaik, tempat favorit, makanan tahun ini, hal paling lucu, yang paling disyukuri */
const PHOTOS = ['/contoh/jalan-hujan-malam.webp', '/contoh/kopi-dan-kue.webp', '/contoh/bakso-berdua.webp', '/contoh/kue-lilin.webp', '/contoh/gandengan.webp'];

export const meta: TemplateMeta = {
  id: 'rekap',
  name: 'Rekap Tahun Kita',
  tagline: 'Malam penghargaan khusus berdua: setahun kalian dirangkum jadi kartu-kartu yang digosok, dibuka, diputar, dan dibalik. Pemenang utamanya sudah jelas.',
  steps: ['Ketuk kartu demi kartu', 'Buka tiap penghargaan', 'Surat akhir tahun'],
  occasions: ['akhirtahun', 'anniv', 'kangen'],
  palette: { bg: '#1d2440', ink: '#fdf3df', accent: '#f2b84b' },
  fields: [
    { key: 'to', label: 'Untuk siapa', placeholder: 'Nama dia', max: 20 },
    { key: 'from', label: 'Dari', placeholder: 'Namamu', max: 20 },
    { key: 'date', label: 'Tanggal jadian', hint: 'Opsional. Dipakai untuk menghitung berapa hari kalian bareng tahun ini dan sejak awal.' },
    {
      key: 'notes',
      label: 'Lima momen tahun ini',
      hint: 'Urutannya: 1 momen terbaik, 2 tempat favorit, 3 makanan tahun ini, 4 hal paling lucu, 5 yang paling aku syukuri. Tiap baris jadi satu kartu penghargaan.',
      min: 3,
      count: 5,
      max: 70,
      placeholder: 'Pemenang kategori ini',
    },
    {
      key: 'photos',
      label: 'Foto pemenang',
      hint: 'Opsional. Foto ke-1 muncul bersama momen ke-1, dan seterusnya.',
      count: 5,
      // tiap foto sudah berpasangan dengan kartu penghargaannya
      captions: false,
    },
    { key: 'title', label: 'Kalimat penutup untuk tahun depan', hint: 'Muncul setelah piala utama naik ke panggung.', max: 40 },
    { key: 'message', label: 'Surat akhir tahun', hint: 'Terselip di amplop pada kartu terakhir.', max: 900, multiline: true },
  ],
  sample: {
    to: 'Ayu',
    from: 'Bram',
    date: '2023-06-17',
    title: 'Tahun depan: lebih banyak kita.',
    notes: [
      'Kehujanan di Braga, terus malah dansa di bawah tenda orang.',
      'Kafe kecil dekat kantormu. Kopinya biasa, obrolannya enggak.',
      'Bakso isi keju. Seminggu tiga kali. Kita nggak menyesal.',
      'Kamu nyanyi lagu ulang tahun di acara nikahan. Satu ruangan hening.',
      'Kamu. Sabar sama aku yang ribet, setahun penuh.',
    ],
    message:
      'Tahun ini nggak selalu gampang, tapi tiap kali aku capek, ujungnya selalu pulang ke kamu. Ke cerewetmu, ke "terserah"-mu, ke tawamu yang kebesaran di tempat umum.\n\nMakasih sudah jadi teman makan bakso, teman nyasar, dan teman diam yang paling enak. Semua penghargaan malam ini sebenarnya cuma alasan buat bilang satu hal: aku bangga jadi pasanganmu.\n\nTahun depan, ayo bikin rekap yang lebih panjang lagi.',
    photos: PHOTOS,
  },
  i18n: {
    ms: {
      name: 'Rekap Tahun Kita',
      tagline: 'Malam anugerah khas untuk berdua: setahun kamu dirumuskan jadi kad-kad yang digosok, dibuka, diputar dan diterbalikkan. Pemenang utamanya sudah jelas.',
      steps: ['Ketik kad demi kad', 'Buka setiap anugerah', 'Surat hujung tahun'],
      fields: {
        to: { label: 'Untuk siapa', placeholder: 'Nama dia' },
        from: { label: 'Daripada', placeholder: 'Nama awak' },
        date: { label: 'Tarikh mula bersama', hint: 'Pilihan. Untuk mengira berapa hari kamu bersama tahun ini dan sejak mula.' },
        notes: {
          label: 'Lima detik tahun ini',
          hint: 'Susunannya: 1 detik terbaik, 2 tempat kegemaran, 3 makanan tahun ini, 4 perkara paling lucu, 5 yang paling aku syukuri. Setiap baris jadi satu kad anugerah.',
          placeholder: 'Pemenang kategori ini',
        },
        photos: { label: 'Foto pemenang', hint: 'Pilihan. Foto ke-1 muncul bersama detik ke-1, dan seterusnya.' },
        title: { label: 'Ayat penutup untuk tahun depan', hint: 'Muncul selepas piala utama naik ke pentas.' },
        message: { label: 'Surat hujung tahun', hint: 'Terselit dalam sampul pada kad terakhir.' },
      },
      sample: {
        to: 'Wardah',
        from: 'Irsyad',
        date: '2023-06-17',
        title: 'Tahun depan: lebih banyak kita.',
        notes: [
          'Kena hujan di Bukit Bintang, lepas tu menari bawah khemah orang.',
          'Kafe kecil dekat pejabat awak. Kopinya biasa, sembangnya tak.',
          'Bakso berkeju. Seminggu tiga kali. Kita tak menyesal.',
          'Awak nyanyi lagu hari jadi di majlis kahwin. Satu dewan senyap.',
          'Awak. Sabar dengan saya yang cerewet, setahun penuh.',
        ],
        message:
          'Tahun ini tak selalu mudah, tapi setiap kali saya penat, hujungnya saya tetap pulang kepada awak. Kepada bebelan awak, kepada "ikut awaklah" awak, kepada ketawa awak yang terlalu kuat di tempat awam.\n\nTerima kasih sebab jadi kawan makan bakso, kawan sesat jalan, dan kawan diam yang paling selesa. Semua anugerah malam ini sebenarnya cuma alasan untuk cakap satu perkara: saya bangga jadi pasangan awak.\n\nTahun depan, jom buat rekap yang lebih panjang lagi.',
        photos: PHOTOS,
      },
    },
    en: {
      name: 'Our Year in Review',
      tagline: 'An awards night just for two: your year turned into cards to scratch, open, spin and flip. The grand prize winner is already obvious.',
      steps: ['Tap through the cards', 'Open every award', 'A year-end letter'],
      fields: {
        to: { label: "Who it's for", placeholder: 'Their name' },
        from: { label: 'From', placeholder: 'Your name' },
        date: { label: 'The day you got together', hint: 'Optional. Used to count your days together this year and since the start.' },
        notes: {
          label: 'Five moments of the year',
          hint: 'In this order: 1 best moment, 2 favourite place, 3 food of the year, 4 funniest thing, 5 what I am most grateful for. Each line becomes one award card.',
          placeholder: 'The winner of this category',
        },
        photos: { label: 'Winner photos', hint: 'Optional. Photo 1 appears with moment 1, and so on.' },
        title: { label: 'A closing line for next year', hint: 'Appears after the grand trophy rises onto the stage.' },
        message: { label: 'Year-end letter', hint: 'Tucked in the envelope on the very last card.' },
      },
      sample: {
        to: 'Daisy',
        from: 'Marcus',
        date: '2023-06-17',
        title: 'Next year: more of us.',
        notes: [
          'Caught in the rain downtown, so we danced under a stranger’s awning.',
          'The tiny cafe near your office. Average coffee, great talks.',
          'Cheesy dumplings. Three times a week. Zero regrets.',
          'You sang Happy Birthday at a wedding. The whole room went quiet.',
          'You. Patient with my chaos, for a whole year.',
        ],
        message:
          'This year was not always easy, but every time I got tired, I ended up coming home to you. To your chatter, to your "whatever you want", to your laugh that is far too loud in public.\n\nThank you for being my dumpling buddy, my getting-lost buddy, and the best quiet company there is. Every award tonight is really just an excuse to say one thing: I am proud to be yours.\n\nNext year, let us make an even longer recap.',
        photos: PHOTOS,
      },
    },
  },
};
