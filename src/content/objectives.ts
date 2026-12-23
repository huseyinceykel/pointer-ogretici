// Alıştırma / kodlama görevi / bütünleştirme -> öğrenme çıktısı (alt hedef) eşlemesi.
// Anahtar: "<modül no>:<adım id>". Değer: modül.objectives içindeki 1 tabanlı sıra ("2.3" = Modül 2, 3. çıktı).
// content/objectives.test.ts her çıktının en az bir alıştırmayla ve her alıştırmanın en az bir çıktıyla eşlendiğini denetler.
export const OBJECTIVE_MAP: Record<string, string[]> = {
  // Modül 1: bellek modeli
  "1:ex-copy": ["1.1"], "1:ex-addr": ["1.1", "1.2"], "1:ex-sizeof": ["1.3"], "1:ex-char": ["1.1"], "1:ex-narrow": ["1.1", "1.3"],
  "1:ex-adjacent": ["1.2", "1.3"], "1:ex-cast": ["1.3"], "1:ex-fill": ["1.2"], "1:kod-bayt": ["1.3"], "1:kod-ayni-yer": ["1.2"], "1:integrate": ["1.1", "1.2", "1.3"],
  // Modül 2: pointer temelleri
  "2:ex-activate": ["2.3"], "2:ex-which-addr": ["2.1", "2.3"], "2:ex-star": ["2.3"], "2:ex-copy": ["2.3"], "2:ex-copy2": ["2.3"], "2:ex-chain": ["2.3"],
  "2:ex-compound": ["2.2"], "2:ex-size": ["2.1"], "2:ex-star-out": ["2.2"], "2:ex-star-trace": ["2.2"], "2:ex-auto-out": ["2.1"], "2:ex-auto-bug": ["2.4"],
  "2:ex-wild": ["2.4"], "2:ex-null": ["2.4"], "2:kod-ikiye-katla": ["2.2"], "2:kod-buyuk": ["2.1", "2.3"], "2:kod-guvenli": ["2.4"], "2:integrate": ["2.1", "2.2", "2.3", "2.4"],
  // Modül 3: pointer ve diziler
  "3:ex-activate": ["3.3"], "3:ex-plus1": ["3.2"], "3:ex-plus1-double": ["3.2"], "3:ex-diff": ["3.2"], "3:ex-sizeof-arr": ["3.1"], "3:ex-walk": ["3.2", "3.3"],
  "3:ex-fill": ["3.3"], "3:ex-eq": ["3.1"], "3:ex-oob": ["3.2", "3.3"], "3:ex-string": ["3.1", "3.3"], "3:kod-topla": ["3.2", "3.3"], "3:kod-ters": ["3.3"],
  "3:kod-uzunluk": ["3.2", "3.3"], "3:integrate": ["3.1", "3.2", "3.3"],
  // Modül 4: pointer ve fonksiyonlar
  "4:ex-activate": ["4.1"], "4:ex-swap": ["4.1"], "4:ex-fill-call": ["4.1"], "4:ex-swap-ptr": ["4.2"], "4:ex-trace-ptr": ["4.1"], "4:ex-array": ["4.3"], "4:ex-sizeof-param": ["4.3"],
  "4:ex-return-ptr": ["4.3"], "4:ex-cpp-ref": ["4.1"], "4:ex-dangling-local": ["4.3"], "4:kod-minmax": ["4.1", "4.3"], "4:kod-bol": ["4.1", "4.2"],
  "4:kod-takas-ref": ["4.1", "4.2"], "4:integrate": ["4.1", "4.2", "4.3"],
  // Modül 5: dinamik bellek
  "5:ex-activate": ["5.2"], "5:ex-size": ["5.1"], "5:ex-fill-size": ["5.1"], "5:ex-calloc": ["5.1"], "5:ex-leak": ["5.2"], "5:ex-uaf": ["5.2"],
  "5:ex-free-guard": ["5.2"], "5:ex-double": ["5.2"], "5:ex-null-after": ["5.2"], "5:ex-new": ["5.1", "5.2"], "5:kod-dizi-olustur": ["5.1"],
  "5:kod-kopyala": ["5.1"], "5:kod-genislet": ["5.1", "5.2"], "5:integrate": ["5.1", "5.2"],
  // Modül 6: köprü konular
  "6:ex-activate": ["6.1"], "6:ex-eq": ["6.1"], "6:ex-struct-size": ["6.2"], "6:ex-arrow": ["6.2"], "6:ex-list": ["6.3"], "6:ex-free-order": ["6.3"],
  "6:ex-leak-list": ["6.3"], "6:ex-fill-link": ["6.3"], "6:kod-basa-ekle": ["6.1", "6.3"], "6:kod-say": ["6.3"], "6:kod-listeyi-sil": ["6.3"], "6:integrate": ["6.2", "6.3"],
};
