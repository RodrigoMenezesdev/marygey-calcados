import { CreditCard, MessageCircle, PencilLine, Trash2, X } from 'lucide-react';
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

  const onlinePaymentUrl = item.paymentUrl?.trim() || null;

  const whatsappUrl = buildWhatsAppOrderUrl(item, {
    selectedColor: selectedColor || item.colors,
    selectedSize: selectedSize || item.sizes,
    paymentMethod,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2c2623]/60 p-2 sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
    >
      <div
        className="relative grid max-h-[95vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-[#e2d8cb] bg-[#faf8f5] shadow-xl md:max-h-[88vh] md:grid-cols-12 md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar visualização ampliada"
          className="absolute top-2.5 right-2.5 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#e2d8cb] bg-white/95 text-[#2c2623] transition-colors hover:bg-[#f2ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Foto ampliada */}
        <div className="aspect-[16/10] w-full overflow-hidden bg-[#f2ece4] md:col-span-5 md:aspect-auto md:h-full">
          <SandalImage
            src={item.imageUrl}
            alt={item.name || 'Modelo Marygey Calçados'}
            className="h-full w-full object-contain p-2"
          />
        </div>

        {/* Coluna direita com rolagem apenas nas opções se necessário e botões sempre acessíveis */}
        <div className="flex max-h-[65vh] flex-col justify-between md:col-span-7 md:max-h-[88vh]">
          <div className="space-y-2.5 overflow-y-auto p-4 pr-10 sm:p-5 sm:pr-11">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#a66a3e]">
                {item.category}
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-2">
                <h3
                  id="quick-view-title"
                  className="font-display text-lg sm:text-xl font-semibold leading-snug text-[#2c2623]"
                >
                  {item.name.trim() || 'Modelo exclusivo'}
                </h3>
                <p className="tabular-nums text-lg font-semibold text-[#2c2623]">
                  {formatPriceBRL(item.price)}
                </p>
              </div>
              <p className="mt-0.5 text-[11px] text-[#6b5f57]">
                Pix · Cartão de Crédito (até 3x) · Cartão de Débito
              </p>
            </div>

            <div className="space-y-2.5 border-t border-[#e2d8cb] pt-2.5 text-xs">
              {/* Cor */}
              <div>
                <p className="text-[11px] font-medium text-[#6b5f57]">
                  {colorOptions.length > 1 ? 'Escolha a cor desejada' : 'Cores disponíveis'}
                </p>
                {colorOptions.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {colorOptions.map((color) => {
                      const active = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          aria-pressed={active}
                          className={`min-h-[30px] cursor-pointer rounded-md border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${active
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

              {/* Numeração */}
              <div>
                <p className="text-[11px] font-medium text-[#6b5f57]">
                  {sizeOptions.length > 1
                    ? 'Escolha a numeração desejada'
                    : 'Numerações disponíveis'}
                </p>
                {sizeOptions.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {sizeOptions.map((size) => {
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={active}
                          className={`tabular-nums min-h-[30px] min-w-[34px] cursor-pointer rounded-md border px-2 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${active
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
                <span className="text-[11px] font-medium text-[#6b5f57]">
                  Preferência de pagamento
                </span>
                <div
                  role="radiogroup"
                  aria-label="Preferência de pagamento"
                  className="mt-1 grid grid-cols-3 gap-1 rounded-lg bg-[#f2ece4] p-1"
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
                        className={`min-h-[30px] cursor-pointer whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${active
                          ? 'bg-white text-[#2c2623] shadow-xs'
                          : 'text-[#6b5f57] hover:text-[#2c2623]'
                          }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
                {paymentMethod === 'Pix' && onlinePaymentUrl && (
                  <p className="mt-1 text-[11px] text-[#6b5f57]">
                    Para QR Code Pix ou pagamento imediato, use{' '}
                    <strong className="font-medium text-[#2c2623]">Pagar online</strong> abaixo.
                  </p>
                )}
              </div>

              {item.notes.trim() && (
                <div>
                  <p className="text-[11px] font-medium text-[#6b5f57]">Detalhes do modelo</p>
                  <p className="mt-0.5 text-xs leading-snug text-[#2c2623]">{item.notes.trim()}</p>
                </div>
              )}
            </div>
          </div>

          {/* Botões fixos na base do modal */}
          <div className="shrink-0 space-y-2 border-t border-[#e2d8cb] bg-[#faf8f5] p-4 sm:px-5 sm:py-3.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {onlinePaymentUrl && (
                <a
                  href={onlinePaymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[#a66a3e] px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                >
                  <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Pagar online</span>
                </a>
              )}

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[#256d49] px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#1e5a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#256d49] ${!onlinePaymentUrl ? 'sm:col-span-2' : ''
                  }`}
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Pedir pelo WhatsApp</span>
              </a>
            </div>

            {isAdmin && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    onEditInCarousel(item.id);
                    onClose();
                  }}
                  className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#d9cdbf] bg-white px-3 py-1.5 text-xs font-medium text-[#2c2623] transition-colors hover:bg-[#f2ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                >
                  <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Editar no carrossel</span>
                </button>

                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#e5c9bf] bg-[#fdf6f3] px-3 py-1.5 text-xs font-medium text-[#8a3a1e] transition-colors hover:bg-[#f9e8e2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8a3a1e]"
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
                        className="min-h-[28px] cursor-pointer rounded-md bg-[#8a3a1e] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#702d15]"
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(false)}
                        className="min-h-[28px] cursor-pointer rounded-md bg-white px-2.5 py-1 text-xs font-medium text-[#2c2623] hover:bg-[#f2ece4]"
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
