import type { Choice, Exercise, Module, Step } from "./types";
import { modul1 } from "./modul1";
import { modul2 } from "./modul2";
import { modul3 } from "./modul3";
import { modul4 } from "./modul4";
import { modul5 } from "./modul5";
import { modul6 } from "./modul6";
import { CODE_TASKS } from "./kodlama";
import { WORKED_EXAMPLES } from "./ornekler";

// ---- Genel çeldiriciler: 3 kademeli geri bildirimin sonuna kadar işleyebilmesi için en az 4 şık ----
const GENERIC: Record<"trace" | "output" | "bug", Choice[]> = {
  output: [
    { text: "Program hata verir ya da çöker", why: "Bu program geçerlidir ve hatasız çalışır; tanımsız davranış içermez." },
    { text: "Ekrana hiçbir şey yazmaz", why: "Program ekrana bir şey yazdırıyor; çıktı boş değil." },
    { text: "Derleyiciye göre değişir", why: "Burada davranış C/C++ standardında tanımlıdır; her derleyicide aynı çıktıyı verir." },
  ],
  trace: [
    { text: "Belirsiz (çöp değer)", why: "Bu noktada değişken başlatılmış durumdadır; değeri belirsiz değildir." },
    { text: "Program bu satırdan önce hata verir", why: "Program bu satıra hatasız ulaşır." },
    { text: "Derleyiciye göre değişir", why: "Burada davranış standartta tanımlıdır; her derleyicide aynıdır." },
  ],
  bug: [{ text: "Derleme hatası verir", why: "Kod derlenir; sorun programın çalışması sırasında ortaya çıkar." }],
};

function padChoices(ex: Exercise): Exercise {
  if (ex.type === "fill" || ex.choices.length >= 4) return ex;
  const have = new Set(ex.choices.map((c) => c.text));
  const extra = GENERIC[ex.type].filter((c) => !have.has(c.text));
  const choices = [...ex.choices, ...extra].slice(0, Math.max(4, ex.choices.length));
  return { ...ex, choices } as Exercise;
}

/** Çözümlü örnekler ilk "uygulama" alıştırmasından önce; kodlama görevleri bütünleştirmeden önce eklenir. */
function build(m: Module): Module {
  let steps: Step[] = m.steps.map((s) => (s.kind === "exercise" ? { ...s, ex: padChoices(s.ex) } : s));

  const examples = WORKED_EXAMPLES[m.n] ?? [];
  if (examples.length) {
    const at = steps.findIndex((s) => s.kind === "exercise" && s.phase !== "activation");
    steps = at < 0 ? [...steps, ...examples] : [...steps.slice(0, at), ...examples, ...steps.slice(at)];
  }

  const tasks = CODE_TASKS[m.n] ?? [];
  if (tasks.length) {
    const at = steps.findIndex((s) => s.kind === "integrate");
    steps = at < 0 ? [...steps, ...tasks] : [...steps.slice(0, at), ...tasks, ...steps.slice(at)];
  }
  return { ...m, steps };
}

export const MODULES: Module[] = [modul1, modul2, modul3, modul4, modul5, modul6].map(build);

export const moduleBySlug = (slug: string) => MODULES.find((m) => m.slug === slug);

export function allExercises(): Exercise[] {
  return MODULES.flatMap((m) => m.steps.filter((s): s is Extract<Step, { kind: "exercise" }> => s.kind === "exercise").map((s) => s.ex));
}
