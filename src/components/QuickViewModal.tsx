import { MessageCircle, PencilLine, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildWhatsAppOrderUrl,
  formatPriceBRL,
  parseOptionList,
  PAYMENT_METHODS,
} from '../data/initialSandals';
import { PaymentMethod, SandalItem } from '../types/sandal';
import { SandalImage } from './SandalImage';

interface QuickViewModalProps {
  item: SandalItem | null;
  isAdmin: boolean;
  onClose: () => void;
  onEditInCarousel: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
}

/**
 * Modal de visualização ampliada ao clicar em um modelo da vitrine.
 * Na loja pública exibe somente seleção de pedido e WhatsApp;
 * no modo ?admin=1 exibe também editar e excluir.
 */
export function QuickViewModal({
  item,
  isAdmin,
  onClose,
  onEditInCarousel,
  onRemoveItem,
}: QuickViewModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');

  const colorOptions = useMemo(() => (item ? parseOptionList(item.colors) : []), [item]);
  const sizeOptions = useMemo(() => (item ? parseOptionList(item.sizes) : []), [item]);

  useEffect(() => {
    setConfirmingDelete(false);
    setSelectedColor(colorOptions[0] ?? '');
    setSelectedSize(sizeOptions[0] ?? '');
    setPaymentMethod('Pix');
  }, [item?.id, colorOptions, sizeOptions]);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const whatsappUrl = buildWhatsAppOrderUrl(item, {
    selectedColor: selectedColor || item.colors,
    selectedSize: selectedSize || item.sizes,
    paymentMethod,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2c2623]/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
    >
      <div
        className="relative grid max-h-[92vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-[#e2d8cb] bg-[#faf8f5] shadow-xl md:grid-cols-12 md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar visualização ampliada"
          className="absolute top-3 right-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e2d8cb] bg-white/95 text-[#2c2623] transition-colors hover:bg-[#f2ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Foto ampliada */}
        <div className="aspect-[4/3] w-full overflow-hidden bg-[#f2ece4] md:col-span-6 md:aspect-auto md:min-h-[460px]">
          <SandalImage
            src={item.imageUrl}
            alt={item.name || 'Modelo Marygey Calçados'}
            className="h-full w-full object-contain p-2 sm:p-3"
          />
        </div>

        {/* Detalhes + seleção de cor, numeração, pagamento e WhatsApp */}
        <div className="flex flex-col justify-between p-6 sm:p-7 md:col-span-6 md:overflow-y-auto">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#a66a3e]">
                {item.category}
              </p>
              <h3
                id="quick-view-title"
                className="font-display mt-1.5 text-2xl font-semibold leading-tight text-[#2c2623]"
              >
                {item.name.trim() || 'Modelo exclusivo'}
              </h3>
              <p className="tabular-nums mt-2 text-xl font-semibold text-[#2c2623]">
                {formatPriceBRL(item.price)}
              </p>
              <p className="mt-1 text-xs text-[#6b5f57]">
                Formas de pagamento aceitas: Pix · Cartão de Crédito · Cartão de Débito
              </p>
            </div>

            <div className="space-y-3.5 border-t border-[#e2d8cb] pt-4 text-sm">
              {/* Seleção de cor */}
              <div>
                <p className="text-xs font-medium text-[#6b5f57]">
                  {colorOptions.length > 1 ? 'Escolha a cor desejada' : 'Cores disponíveis'}
                </p>
                {colorOptions.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {colorOptions.map((color) => {
                      const active = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          aria-pressed={active}
                          className={`min-h-[34px] cursor-pointer rounded-md border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                            active
                              ? 'border-[#2c2623] bg-[#2c2623] text-white'
                              : 'border-[#d9cdbf] bg-white text-[#2c2623] hover:bg-[#f2ece4]'
                          }`}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-0.5 text-[#2c2623]">A combinar pelo WhatsApp</p>
                )}
              </div>

              {/* Seleção de numeração */}
              <div>
                <p className="text-xs font-medium text-[#6b5f57]">
                  {sizeOptions.length > 1
                    ? 'Escolha a numeração desejada'
                    : 'Numerações disponíveis'}
                </p>
                {sizeOptions.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {sizeOptions.map((size) => {
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={active}
                          className={`tabular-nums min-h-[34px] min-w-[38px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                            active
                              ? 'border-[#a66a3e] bg-[#a66a3e] text-white'
                              : 'border-[#d9cdbf] bg-white text-[#2c2623] hover:bg-[#f2ece4]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-0.5 text-[#2c2623]">A combinar pelo WhatsApp</p>
                )}
              </div>

              {/* Preferência de pagamento */}
              <div>
                <span className="text-xs font-medium text-[#6b5f57]">
                  Preferência de pagamento
                </span>
                <div
                  role="radiogroup"
                  aria-label="Preferência de pagamento"
                  className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#f2ece4] p-1"
                >
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentMethod === method;
                    const shortLabel =
                      method === 'Cartão de Crédito'
                        ? 'Crédito'
                        : method === 'Cartão de Débito'
                          ? 'Débito'
                          : 'Pix';
                    return (
                      <button
                        key={method}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPaymentMethod(method)}
                        className={`min-h-[34px] cursor-pointer whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                          active
                            ? 'bg-white text-[#2c2623] shadow-xs'
                            : 'text-[#6b5f57] hover:text-[#2c2623]'
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {item.notes.trim() && (
                <div>
                  <p className="text-xs font-medium text-[#6b5f57]">Detalhes do modelo</p>
                  <p className="mt-0.5 leading-relaxed text-[#2c2623]">{item.notes.trim()}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 border-t border-[#e2d8cb] pt-5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#256d49] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e5a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#256d49]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Pedir pelo WhatsApp</span>
            </a>

            {isAdmin && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    onEditInCarousel(item.id);
                    onClose();
                  }}
                  className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#d9cdbf] bg-white px-3.5 py-2 text-xs font-medium text-[#2c2623] transition-colors hover:bg-[#f2ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                >
                  <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Editar no carrossel</span>
                </button>

                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#e5c9bf] bg-[#fdf6f3] px-3.5 py-2 text-xs font-medium text-[#8a3a1e] transition-colors hover:bg-[#f9e8e2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8a3a1e]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Excluir modelo</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[#d8a48f] bg-[#fdf3ef] px-2.5 py-1">
                    <span className="text-xs font-medium text-[#8a3a1e]">Excluir?</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveItem(item.id);
                          onClose();
                        }}
                        className="min-h-[30px] cursor-pointer rounded-md bg-[#8a3a1e] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#702d15]"
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(false)}
                        className="min-h-[30px] cursor-pointer rounded-md bg-white px-2.5 py-1 text-xs font-medium text-[#2c2623] hover:bg-[#f2ece4]"
                      >
                        Não
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
