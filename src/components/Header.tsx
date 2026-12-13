import { Plus } from 'lucide-react';

interface HeaderProps {
  onNewModelClick: () => void;
}

/**
 * Barra superior limpa com 3 zonas:
 * 1) Marca Marygey Calçados
 * 2) Links de navegação em linha única
 * 3) Botão de ação principal (+ Novo modelo)
 */
export function Header({ onNewModelClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#e2d8cb] bg-[#faf8f5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zona 1: Nome da loja */}
        <a
          href="#topo"
          className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight text-[#2c2623] transition-colors hover:text-[#a66a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] sm:text-2xl"
        >
          Marygey Calçados
        </a>

        {/* Zona 2: Navegação concisa */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-7 text-sm font-medium text-[#6b5f57] md:flex"
        >
          <a
            href="#carrossel"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
          >
            Carrossel
          </a>
          <a
            href="#vitrine"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
          >
            Vitrine
          </a>
          <a
            href="#backup"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
          >
            Backup
          </a>
          <a
            href="#sobre"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
          >
            Sobre
          </a>
        </nav>

        {/* Zona 3: Ação principal única */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onNewModelClick}
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#a66a3e] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#faf8f5]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Novo modelo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
