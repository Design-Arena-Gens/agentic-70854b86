import PromptAssistant from "../components/PromptAssistant";

export default function Page() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Assistente Construtor de Prompts</h1>
        <p className="text-gray-600 mt-1">Crie prompts complexos, robustos e claros. O assistente faz perguntas necess?rias antes de gerar.</p>
      </header>
      <PromptAssistant />
      <footer className="mt-10 text-center text-xs text-gray-500">
        Feito para Vercel ? PT-BR ? Sem depend?ncia de LLM
      </footer>
    </main>
  );
}
