"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";

type TaskType = "C?digo" | "Escrita" | "An?lise" | "Brainstorming" | "Tradu??o" | "Planejamento";

type BuilderState = {
  objetivo: string;
  tipo: TaskType | "";
  contexto: string;
  publico: string;
  tom: string;
  formatoSaida: string;
  requisitos: string;
  exemplos: string;
  ferramentas: string;
  idioma: string;
  comprimento: "curto" | "m?dio" | "longo" | "";
  persona: string;
  foraDoEscopo: string;
  respostaPreferida: "somente_resultado" | "resultado_com_breve_explicacao" | "passo_a_passo_resumido" | "tabela" | "checklist" | "";
};

const INITIAL_STATE: BuilderState = {
  objetivo: "",
  tipo: "",
  contexto: "",
  publico: "",
  tom: "",
  formatoSaida: "",
  requisitos: "",
  exemplos: "",
  ferramentas: "",
  idioma: "Portugu?s (Brasil)",
  comprimento: "",
  persona: "Especialista s?nior, pragm?tico e did?tico",
  foraDoEscopo: "",
  respostaPreferida: "resultado_com_breve_explicacao",
};

const REQUIRED_KEYS: (keyof BuilderState)[] = ["objetivo", "tipo", "formatoSaida", "idioma"];

function useLocalStorage<T>(key: string, defaultValue: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return defaultValue;
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : defaultValue;
    } catch {
      return defaultValue;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue] as const;
}

function suggestedQuestions(state: BuilderState): string[] {
  const q: string[] = [];
  if (!state.objetivo.trim()) q.push("Qual ? o objetivo principal?");
  if (!state.tipo) q.push("Qual o tipo de tarefa (c?digo, escrita, etc.)?");
  if (!state.formatoSaida.trim()) q.push("Qual formato de sa?da voc? espera?");
  if (!state.publico.trim() && ["Escrita", "An?lise", "Planejamento"].includes(state.tipo as TaskType)) q.push("Quem ? o p?blico-alvo?");
  if (!state.requisitos.trim()) q.push("Quais restri??es ou crit?rios de aceita??o existem?");
  if (["C?digo"].includes(state.tipo as TaskType) && !state.ferramentas.trim()) q.push("H? stack, vers?es ou padr?es de c?digo obrigat?rios?");
  if (["C?digo"].includes(state.tipo as TaskType) && !state.exemplos.trim()) q.push("Tem exemplos de entrada/sa?da, APIs ou dados de teste?");
  if (["Tradu??o"].includes(state.tipo as TaskType) && !state.tom.trim()) q.push("H? prefer?ncias de tom/estilo na tradu??o?");
  if (["Escrita"].includes(state.tipo as TaskType) && !state.comprimento) q.push("Qual o comprimento desejado (curto, m?dio, longo)?");
  if (!state.foraDoEscopo.trim()) q.push("O que est? fora do escopo e deve ser evitado?");
  return q;
}

function buildPrompt(state: BuilderState) {
  const lines: string[] = [];
  lines.push("[SYSTEM]");
  lines.push(
    `Voc? ? ${state.persona}. Sempre fa?a perguntas de esclarecimento quando faltarem informa??es cr?ticas. Seja objetivo, evite divagar, e valide suposi??es expl?citas. N?o revele racioc?nio interno; apresente apenas conclus?es ?teis.`
  );
  if (state.tom || state.publico) {
    lines.push("");
    lines.push("Prefer?ncias de estilo:");
    if (state.publico) lines.push(`- P?blico-alvo: ${state.publico}`);
    if (state.tom) lines.push(`- Tom: ${state.tom}`);
  }

  lines.push("");
  lines.push("[DEVELOPER]");
  const requisitos: string[] = [];
  if (state.requisitos) requisitos.push(...state.requisitos.split(/\n+/).map(s=>s.trim()).filter(Boolean));
  if (state.foraDoEscopo) requisitos.push(`Evitar fora do escopo: ${state.foraDoEscopo}`);
  if (state.comprimento) requisitos.push(`Comprimento desejado: ${state.comprimento}`);
  if (state.idioma) requisitos.push(`Idioma da resposta: ${state.idioma}`);
  if (state.ferramentas) requisitos.push(`Ferramentas/stack: ${state.ferramentas}`);
  if (state.formatoSaida) requisitos.push(`Formato de sa?da: ${state.formatoSaida}`);
  if (state.respostaPreferida) requisitos.push(`Estilo de resposta: ${state.respostaPreferida}`);
  if (requisitos.length) {
    lines.push("Requisitos e crit?rios:");
    requisitos.forEach(r => lines.push(`- ${r}`));
  }

  lines.push("");
  lines.push("[USER]");
  lines.push(`Objetivo: ${state.objetivo || "(definir)"}`);
  if (state.tipo) lines.push(`Tipo de tarefa: ${state.tipo}`);
  if (state.contexto) lines.push(`Contexto: ${state.contexto}`);
  if (state.exemplos) lines.push("Exemplos/Refer?ncias:\n" + state.exemplos);

  return lines.join("\n");
}

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="section-title">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export default function PromptAssistant() {
  const [state, setState] = useLocalStorage<BuilderState>("prompt-assistant:v1", INITIAL_STATE);
  const [step, setStep] = useState<number>(1);
  const prompt = useMemo(() => buildPrompt(state), [state]);
  const questions = useMemo(() => suggestedQuestions(state), [state]);

  function update<K extends keyof BuilderState>(key: K, value: BuilderState[K]) {
    setState({ ...state, [key]: value });
  }

  function resetAll() {
    setState(INITIAL_STATE);
    setStep(1);
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
  }

  const steps = [
    { id: 1, label: "Objetivo" },
    { id: 2, label: "Tipo" },
    { id: 3, label: "Contexto" },
    { id: 4, label: "P?blico & Tom" },
    { id: 5, label: "Sa?da" },
    { id: 6, label: "Requisitos" },
    { id: 7, label: "Exemplos & Ferramentas" },
    { id: 8, label: "Revis?o" },
  ];

  const missingRequired = REQUIRED_KEYS.filter(k => !String(state[k] ?? "").trim());

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="space-y-6 lg:col-span-2">
        <Section
          title="Assistente Interativo"
          right={
            <div className="flex items-center gap-2">
              <button className="btn btn-ghost" onClick={() => setStep(s => Math.max(1, s - 1))}>Anterior</button>
              <div className="text-xs text-gray-500">Etapa {step}/8</div>
              <button className="btn btn-ghost" onClick={() => setStep(s => Math.min(8, s + 1))}>Pr?xima</button>
              <button className="btn btn-secondary" onClick={resetAll}>Limpar</button>
            </div>
          }
        >
          <div className="flex flex-wrap gap-2 mb-4">
            {steps.map(s => (
              <button
                key={s.id}
                className={clsx(
                  "px-3 py-1.5 rounded-md text-xs border",
                  step === s.id ? "bg-gray-900 text-white border-gray-900" : "bg-white hover:bg-gray-100 border-gray-300"
                )}
                onClick={() => setStep(s.id)}
              >
                {s.id}. {s.label}
              </button>
            ))}
          </div>

          {step === 1 && (
            <div className="grid gap-4">
              <div>
                <label className="label">Objetivo principal</label>
                <textarea className="input h-28" value={state.objetivo} onChange={e=>update("objetivo", e.target.value)} placeholder="Descreva o que voc? precisa alcan?ar." />
              </div>
              <div>
                <label className="label">Persona do assistente</label>
                <input className="input" value={state.persona} onChange={e=>update("persona", e.target.value)} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid sm:grid-cols-2 gap-3">
              {["C?digo","Escrita","An?lise","Brainstorming","Tradu??o","Planejamento"].map(t => (
                <button
                  key={t}
                  onClick={()=>update("tipo", t as TaskType)}
                  className={clsx("border rounded-lg px-4 py-3 text-left",
                    state.tipo===t ? "border-brand-500 ring-2 ring-brand-200" : "border-gray-300 hover:bg-gray-50")}
                >
                  <div className="font-medium">{t}</div>
                  <div className="text-xs text-gray-500">{t === "C?digo" ? "Implementa??o, corre??o, refatora??o" : t === "Escrita" ? "Artigos, e-mails, documenta??o" : t === "An?lise" ? "Compara??es, decis?es, relat?rios" : t === "Brainstorming" ? "Ideias, caminhos, alternativas" : t === "Tradu??o" ? "PT/EN/ES com estilo" : "Planos, roadmaps, escopo"}</div>
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-4">
              <div>
                <label className="label">Contexto relevante</label>
                <textarea className="input h-28" value={state.contexto} onChange={e=>update("contexto", e.target.value)} placeholder="Regras de neg?cio, links, restri??es, ambiente, dados dispon?veis..." />
              </div>
              <div>
                <label className="label">Fora do escopo</label>
                <input className="input" value={state.foraDoEscopo} onChange={e=>update("foraDoEscopo", e.target.value)} placeholder="O que evitar para n?o perder foco" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">P?blico-alvo</label>
                <input className="input" value={state.publico} onChange={e=>update("publico", e.target.value)} placeholder="Ex.: devs s?niores, gestores, clientes finais" />
              </div>
              <div>
                <label className="label">Tom/Estilo</label>
                <input className="input" value={state.tom} onChange={e=>update("tom", e.target.value)} placeholder="Ex.: t?cnico, direto, did?tico, formal" />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="grid gap-4">
              <div>
                <label className="label">Formato de sa?da desejado</label>
                <input className="input" value={state.formatoSaida} onChange={e=>update("formatoSaida", e.target.value)} placeholder="Ex.: passos numerados, JSON, tabela Markdown, c?digo completo..." />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {(["curto","m?dio","longo"] as const).map(c => (
                  <button key={c} className={clsx("border rounded-lg px-4 py-2",
                    state.comprimento===c ? "border-brand-500 ring-2 ring-brand-200" : "border-gray-300 hover:bg-gray-50")}
                    onClick={()=>update("comprimento", c)}
                  >{c}</button>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <select className="input" value={state.respostaPreferida} onChange={e=>update("respostaPreferida", e.target.value as BuilderState["respostaPreferida"]) }>
                  <option value="">Estilo de resposta</option>
                  <option value="somente_resultado">Somente resultado</option>
                  <option value="resultado_com_breve_explicacao">Resultado + breve explica??o</option>
                  <option value="passo_a_passo_resumido">Passo a passo resumido</option>
                  <option value="tabela">Tabela</option>
                  <option value="checklist">Checklist</option>
                </select>
                <input className="input" value={state.idioma} onChange={e=>update("idioma", e.target.value)} placeholder="Idioma da resposta" />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="grid gap-4">
              <div>
                <label className="label">Requisitos & crit?rios de aceita??o</label>
                <textarea className="input h-40" value={state.requisitos} onChange={e=>update("requisitos", e.target.value)} placeholder="Uma regra por linha (validar entradas, cobrir edge cases, padr?es de projeto, etc.)" />
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="grid gap-4">
              <div>
                <label className="label">Exemplos / Few-shot / Refer?ncias</label>
                <textarea className="input h-40" value={state.exemplos} onChange={e=>update("exemplos", e.target.value)} placeholder="Cole exemplos de entrada/sa?da, links de docs, trechos de c?digo, etc." />
              </div>
              <div>
                <label className="label">Ferramentas / Stack / Ambiente</label>
                <input className="input" value={state.ferramentas} onChange={e=>update("ferramentas", e.target.value)} placeholder="Ex.: Node 20, Next.js 14, Postgres 16, AWS, padr?es..." />
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="grid gap-4">
              <div className="text-sm text-gray-700">Revise suas escolhas; o assistente far? perguntas se algo cr?tico estiver faltando.</div>
              <div className="flex flex-wrap gap-2">
                {missingRequired.length === 0 ? (
                  <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700">Campos essenciais preenchidos</span>
                ) : (
                  <span className="text-xs px-2 py-1 rounded bg-amber-100 text-amber-700">H? campos essenciais em branco</span>
                )}
              </div>
            </div>
          )}
        </Section>

        <Section title="Perguntas de esclarecimento sugeridas" right={<button className="btn btn-ghost" onClick={()=>copy(questions.map(q=>`- ${q}`).join("\n"))}>Copiar</button>}>
          {questions.length ? (
            <ul className="list-disc pl-5 text-sm text-gray-800 space-y-1">
              {questions.map((q,i)=>(<li key={i}>{q}</li>))}
            </ul>
          ) : (
            <div className="text-sm text-gray-500">Nenhuma pergunta pendente no momento.</div>
          )}
        </Section>
      </div>

      <div className="space-y-6">
        <Section title="Prompt Final" right={<>
          <button className="btn btn-ghost" onClick={()=>copy(prompt)}>Copiar</button>
        </>}>
          <textarea className="input h-[420px] font-mono text-[12px]" value={prompt} onChange={()=>{}} readOnly />
        </Section>

        <Section title="Resumo" right={<button className="btn btn-ghost" onClick={()=>copy(JSON.stringify(state, null, 2))}>Copiar JSON</button>}>
          <div className="text-sm text-gray-700 space-y-2">
            <Row k="Objetivo" v={state.objetivo} />
            <Row k="Tipo" v={state.tipo} />
            <Row k="Formato" v={state.formatoSaida} />
            <Row k="Idioma" v={state.idioma} />
            <Row k="P?blico" v={state.publico} />
            <Row k="Tom" v={state.tom} />
          </div>
        </Section>
      </div>
    </div>
  );
}

function Row({k, v}:{k:string, v:string}){
  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="text-gray-500">{k}</div>
      <div className="col-span-2 font-medium break-words">{v || <span className="text-gray-400">?</span>}</div>
    </div>
  );
}
