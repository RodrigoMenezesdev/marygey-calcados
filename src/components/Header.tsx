import { MessageCircle, Plus } from 'lucide-react';
import { WHATSAPP_PHONE } from '../data/initialSandals';

interface HeaderProps {
  isAdmin: boolean;
  onNewModelClick: () => void;
}

/**
 * Barra superior limpa com 3 zonas:
 * 1) Marca Marygey Calçados
 * 2) Links de navegação em linha única
 * 3) Ação principal única (Atendimento WhatsApp na loja pública ou + Novo modelo no modo ?admin=1)
 */
export function Header({ isAdmin, onNewModelClick }: HeaderProps) {
  const generalWhatsAppUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    'Olá, Marygey Calçados! Gostaria de conhecer os modelos disponíveis de rasteirinhas e papetes.'
  )}`;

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
            Destaques
          </a>
          <a
            href="#vitrine"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
          >
            Coleção
          </a>
          {isAdmin && (
            <a
              href="#backup"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
            >
              Backup
            </a>
          )}
          <a
            href="#sobre"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
          >
            Sobre
          </a>
        </nav>

        {/* Zona 3: Ação principal única */}
        <div className="flex shrink-0 items-center">
          {isAdmin ? (
            <button
              type="button"
              onClick={onNewModelClick}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#a66a3e] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#faf8f5]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Novo modelo</span>
            </button>
          ) : (
            <a
              href={generalWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#a66a3e] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#faf8f5]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Atendimento</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
