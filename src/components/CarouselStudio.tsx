import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  ImagePlus,
  MessageCircle,
} from 'lucide-react';
import {
  RefObject,
  TouchEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  buildWhatsAppOrderUrl,
  formatPriceBRL,
} from '../data/initialSandals';
import { SandalItem } from '../types/sandal';
import { SandalImage } from './SandalImage';

interface CarouselStudioProps {
  items: SandalItem[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onQuickView: (item: SandalItem) => void;
  newNameInputRef?: RefObject<HTMLInputElement | null>;
  editNameInputRef?: RefObject<HTMLInputElement | null>;
}

export function CarouselStudio({
  items,
  activeIndex,
  onSelectIndex,
  onQuickView,
}: CarouselStudioProps) {
  const [imageFit, setImageFit] = useState<'cover' | 'contain'>('cover');

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;
  const activeItem = items[safeIndex] ?? null;
  const onlinePaymentUrl = activeItem?.paymentUrl?.trim() || null;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (items.length <= 1) return;
      const target = event.target as HTMLElement | null;
      const isEditingField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isEditingField) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onSelectIndex((safeIndex - 1 + items.length) % items.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onSelectIndex((safeIndex + 1) % items.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items.length, safeIndex, onSelectIndex]);

  const handlePrev = () => {
    if (items.length <= 1) return;
    onSelectIndex((safeIndex - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    if (items.length <= 1) return;
    onSelectIndex((safeIndex + 1) % items.length);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null || items.length <= 1) {
      return;
    }
    const touch = event.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.clientX - touchStartX.current;
    const deltaY = touch.clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  return (
    <section id="carrossel" className="py-8 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 border-b border-[#e2d8cb] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#a66a3e]">
            Coleção Feminina · Rasteirinhas e Papetes
          </p>
          <h1
            className="font-display mt-1.5 text-[clamp(2.15rem,4vw,3.35rem)] leading-[1.12] font-semibold tracking-tight text-[#2c2623]"
            style={{ textWrap: 'balance' }}
          >
            Marygey Calçados
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[#6b5f57]">
            Rasteirinhas delicadas e papetes anatômicas desenvolvidas para unir leveza, acabamento artesanal e conforto o dia todo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-[#6b5f57]">
          <span className="tabular-nums font-medium text-[#2c2623]">
            {items.length} {items.length === 1 ? 'modelo disponível' : 'modelos disponíveis'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Deslize para navegar ou escolha seu favorito</span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {activeItem ? (
            <div className="space-y-4">
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative touch-pan-y overflow-hidden rounded-xl border border-[#e2d8cb] bg-[#f2ece4] transition-colors duration-150"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <SandalImage
                    src={activeItem.imageUrl}
                    alt={activeItem.name || 'Modelo Marygey Calçados'}
                    className={`h-full w-full ${imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                      }`}
                  />
                </div>

                {items.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Modelo anterior"
                      className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#e2d8cb] bg-[#faf8f5]/92 text-[#2c2623] shadow-sm transition-transform duration-150 hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Próximo modelo"
                      className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#e2d8cb] bg-[#faf8f5]/92 text-[#2c2623] shadow-sm transition-transform duration-150 hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-[#e2d8cb] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6b5f57]">
                    <span>{activeItem.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-[#a66a3e]">
                      {formatPriceBRL(activeItem.price)}
                    </span>
                    {activeItem.colors && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{activeItem.colors}</span>
                      </>
                    )}
                    {activeItem.sizes && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Tam. {activeItem.sizes}</span>
                      </>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-base font-semibold text-[#2c2623]">
                    {activeItem.name.trim() || 'Modelo sem nome'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setImageFit((prev) => (prev === 'cover' ? 'contain' : 'cover'))}
                    className="cursor-pointer whitespace-nowrap rounded-md border border-[#e2d8cb] bg-[#faf8f5] px-2.5 py-1 text-xs font-medium text-[#6b5f57] transition-colors hover:bg-[#f2ece4] hover:text-[#2c2623] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                  >
                    {imageFit === 'cover' ? 'Ver foto inteira' : 'Preencher moldura'}
                  </button>

                  {items.length > 1 && (
                    <div
                      className="flex items-center gap-1.5"
                      role="tablist"
                      aria-label="Indicadores do carrossel"
                    >
                      {items.map((item, idx) => {
                        const isActive = idx === safeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-label={`Ir para slide ${idx + 1}: ${item.name || 'Modelo'}`}
                            onClick={() => onSelectIndex(idx)}
                            className={`h-2.5 cursor-pointer rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${isActive
                              ? 'w-6 bg-[#a66a3e]'
                              : 'w-2.5 bg-[#d9cdbf] hover:bg-[#b59f89]'
                              }`}
                          />
                        );
                      })}
                    </div>
                  )}

                  <span className="tabular-nums text-xs font-medium text-[#6b5f57]">
                    {String(safeIndex + 1).padStart(2, '0')} /{' '}
                    {String(items.length).padStart(2, '0')}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#6b5f57]">
                  <span>Destaques da coleção</span>
                </div>

                <div className="flex gap-3 overflow-x-auto pb-2">
                  {items.map((item, idx) => {
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectIndex(idx)}
                        aria-label={`Selecionar ${item.name || `slide ${idx + 1}`}`}
                        className={`block h-18 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-[#f2ece4] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${isActive
                          ? 'border-[#a66a3e] ring-2 ring-[#a66a3e]/35'
                          : 'border-[#e2d8cb] opacity-80 hover:opacity-100'
                          }`}
                      >
                        <SandalImage
                          src={item.imageUrl}
                          alt={item.name || `Miniatura ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#d8cbba] bg-[#f2ece4]/60 p-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#a66a3e] shadow-xs">
                <ImagePlus className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#2c2623]">
                Nova coleção chegando em breve
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#6b5f57]">
                Estamos preparando novos modelos de rasteirinhas e papetes. Acompanhe o @marygeycalcados ou fale com nossa equipe pelo WhatsApp.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          {activeItem ? (
            <div className="rounded-xl border border-[#e2d8cb] bg-white p-6 sm:p-7">
              <p className="text-xs font-medium uppercase tracking-wider text-[#a66a3e]">
                {activeItem.category} em destaque
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-semibold leading-tight text-[#2c2623]">
                {activeItem.name.trim() || 'Modelo exclusivo'}
              </h2>
              <p className="tabular-nums mt-3 text-2xl font-semibold text-[#2c2623]">
                {formatPriceBRL(activeItem.price)}
              </p>
              <p className="mt-1 text-xs text-[#6b5f57]">
                Pix · Cartão de Crédito (até 3x)
              </p>

              <div className="mt-5 space-y-3 border-t border-[#efe7dc] pt-5 text-sm">
                {activeItem.colors.trim() && (
                  <div>
                    <span className="text-xs font-medium text-[#6b5f57]">Cores disponíveis</span>
                    <p className="mt-0.5 text-[#2c2623]">{activeItem.colors}</p>
                  </div>
                )}

                {activeItem.sizes.trim() && (
                  <div>
                    <span className="text-xs font-medium text-[#6b5f57]">Numerações</span>
                    <p className="tabular-nums mt-0.5 text-[#2c2623]">{activeItem.sizes}</p>
                  </div>
                )}

                {activeItem.notes.trim() && (
                  <div>
                    <span className="text-xs font-medium text-[#6b5f57]">Sobre este modelo</span>
                    <p className="mt-0.5 leading-relaxed text-[#6b5f57]">
                      {activeItem.notes}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-2.5 border-t border-[#efe7dc] pt-5">
                {onlinePaymentUrl && (
                  <a
                    href={onlinePaymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#a66a3e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                  >
                    <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Pagar online</span>
                  </a>
                )}

                <a
                  href={buildWhatsAppOrderUrl(activeItem)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#256d49] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e5a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#256d49]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Pedir pelo WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => onQuickView(activeItem)}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-4 py-2 text-xs font-medium text-[#2c2623] transition-colors hover:bg-[#f2ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Escolher cor, numeração e pagamento</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#e2d8cb] bg-white p-6">
              <h2 className="font-display text-xl font-semibold text-[#2c2623]">
                Atendimento Marygey Calçados
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6b5f57]">
                Fale diretamente com nossa equipe pelo WhatsApp para consultar modelos,
                tamanhos e encomendas personalizadas.
              </p>
              <a
                href="https://wa.me/5521993385119"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#256d49] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e5a3c]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Conversar no WhatsApp</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}