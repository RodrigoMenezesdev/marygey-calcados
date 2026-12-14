import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  ImagePlus,
  MessageCircle,
  PencilLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  ChangeEvent,
  DragEvent,
  FormEvent,
  RefObject,
  TouchEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AVAILABLE_SIZES_LIST,
  buildWhatsAppOrderUrl,
  formatPriceBRL,
  isValidImageFile,
  optimizeImageFileToBlob,
} from '../data/initialSandals';
import { SandalCategory, SandalItem } from '../types/sandal';
import { SandalImage } from './SandalImage';

export type StudioPanelMode = 'edit' | 'create';

export interface NewSandalPayload {
  name: string;
  category: SandalCategory;
  price: string;
  colors: string;
  sizes: string;
  notes: string;
  file: File;
}

interface CarouselStudioProps {
  items: SandalItem[];
  isAdmin: boolean;
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onQuickView: (item: SandalItem) => void;
  panelMode: StudioPanelMode;
  onChangePanelMode: (mode: StudioPanelMode) => void;
  onCreateModel: (payload: NewSandalPayload) => Promise<void>;
  onAddBatchFiles: (files: FileList | File[]) => Promise<void>;
  onReplaceImage: (id: string, file: File) => Promise<void>;
  onUpdateItem: (id: string, patch: Partial<SandalItem>) => void;
  onRemoveItem: (id: string) => void;
  onRestoreExamples: () => void;
  isProcessingUpload: boolean;
  uploadError: string | null;
  newNameInputRef: RefObject<HTMLInputElement | null>;
  editNameInputRef: RefObject<HTMLInputElement | null>;
}

/** Alterna um número na lista de tamanhos separados por vírgula */
function toggleSizeInString(currentSizes: string, size: string): string {
  const tokens = currentSizes
    .split(/[,;/\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const exists = tokens.includes(size);
  const next = exists ? tokens.filter((t) => t !== size) : [...tokens, size];
  next.sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  return next.join(', ');
}

/**
 * Estúdio principal com carrossel interativo (setas, miniaturas e deslize no celular),
 * painel "+ Adicionar Novo Modelo" e editor com salvamento automático no IndexedDB.
 */
export function CarouselStudio({
  items,
  isAdmin,
  activeIndex,
  onSelectIndex,
  onQuickView,
  panelMode,
  onChangePanelMode,
  onCreateModel,
  onAddBatchFiles,
  onReplaceImage,
  onUpdateItem,
  onRemoveItem,
  onRestoreExamples,
  isProcessingUpload,
  uploadError,
  newNameInputRef,
  editNameInputRef,
}: CarouselStudioProps) {
  const [isDraggingOverStage, setIsDraggingOverStage] = useState(false);
  const [isDraggingOverNewPhoto, setIsDraggingOverNewPhoto] = useState(false);
  const [imageFit, setImageFit] = useState<'cover' | 'contain'>('cover');
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  // Estado do formulário "+ Adicionar Novo Modelo"
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<SandalCategory>('Rasteirinha');
  const [newPrice, setNewPrice] = useState('');
  const [newColors, setNewColors] = useState('');
  const [newSizes, setNewSizes] = useState('34, 35, 36, 37, 38, 39');
  const [newNotes, setNewNotes] = useState('');
  const [newFile, setNewFile] = useState<File | null>(null);
  const [newPreviewUrl, setNewPreviewUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const batchInputRef = useRef<HTMLInputElement>(null);
  const newPhotoInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;
  const activeItem = items[safeIndex] ?? null;

  // Limpa confirmação de exclusão ao trocar de slide
  useEffect(() => {
    setConfirmingDeleteId(null);
  }, [activeItem?.id]);

  // Navegação por teclado no computador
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

  // Suporte a deslize (swipe) horizontal no celular e tablet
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

    // Dispara troca de slide apenas se o gesto for predominantemente horizontal
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  const handleSelectNewPhoto = async (file: File) => {
    if (!isValidImageFile(file)) {
      setFormError('Escolha um arquivo de imagem válido (JPG, PNG, WebP ou similar).');
      return;
    }
    setFormError(null);
    const { previewUrl } = await optimizeImageFileToBlob(file);
    setNewFile(file);
    setNewPreviewUrl(previewUrl);
  };

  const handleNewPhotoInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await handleSelectNewPhoto(file);
      event.target.value = '';
    }
  };

  const handleCreateSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!newFile) {
      setFormError('Selecione uma foto da rasteirinha ou papete para salvar o modelo.');
      return;
    }

    setFormError(null);
    await onCreateModel({
      name: newName.trim(),
      category: newCategory,
      price: newPrice.trim(),
      colors: newColors.trim(),
      sizes: newSizes.trim(),
      notes: newNotes.trim(),
      file: newFile,
    });

    // Limpa o formulário após salvar no IndexedDB
    setNewName('');
    setNewPrice('');
    setNewColors('');
    setNewSizes('34, 35, 36, 37, 38, 39');
    setNewNotes('');
    setNewFile(null);
    setNewPreviewUrl('');
    onChangePanelMode('edit');
  };

  const handleBatchFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      await onAddBatchFiles(event.target.files);
      event.target.value = '';
    }
  };

  const handleReplaceChange = async (event: ChangeEvent<HTMLInputElement>) => {
    if (activeItem && event.target.files && event.target.files[0]) {
      await onReplaceImage(activeItem.id, event.target.files[0]);
      event.target.value = '';
    }
  };

  const handleStageDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDraggingOverStage) setIsDraggingOverStage(true);
  };

  const handleStageDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOverStage(false);
  };

  const handleStageDrop = async (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOverStage(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      await onAddBatchFiles(event.dataTransfer.files);
    }
  };

  const handleNewPhotoDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDraggingOverNewPhoto) setIsDraggingOverNewPhoto(true);
  };

  const handleNewPhotoDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOverNewPhoto(false);
  };

  const handleNewPhotoDrop = async (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOverNewPhoto(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await handleSelectNewPhoto(file);
    }
  };

  const categories: SandalCategory[] = ['Rasteirinha', 'Papete'];

  const renderSizeSelector = (value: string, onChange: (nextSizes: string) => void) => {
    const selectedTokens = value
      .split(/[,;/\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {AVAILABLE_SIZES_LIST.map((size) => {
            const active = selectedTokens.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => onChange(toggleSizeInString(value, size))}
                aria-pressed={active}
                className={`tabular-nums min-h-[34px] min-w-[38px] cursor-pointer rounded-md border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                  active
                    ? 'border-[#a66a3e] bg-[#a66a3e] text-white'
                    : 'border-[#d9cdbf] bg-[#faf8f5] text-[#6b5f57] hover:bg-[#f2ece4] hover:text-[#2c2623]'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ex.: 34, 35, 36, 37, 38, 39"
          aria-label="Numerações disponíveis"
          className="w-full rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3 py-2 text-xs text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
        />
      </div>
    );
  };

  return (
    <section id="carrossel" className="py-8 sm:py-12">
      {/* Inputs ocultos de arquivo */}
      <input
        ref={batchInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleBatchFileChange}
        className="sr-only"
        aria-label="Selecionar várias fotos do dispositivo"
      />
      <input
        ref={newPhotoInputRef}
        type="file"
        accept="image/*"
        onChange={handleNewPhotoInputChange}
        className="sr-only"
        aria-label="Selecionar foto para novo modelo"
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        onChange={handleReplaceChange}
        className="sr-only"
        aria-label="Trocar imagem do modelo selecionado"
      />

      {/* Cabeçalho editorial da loja */}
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
            {isAdmin
              ? 'Modo administração ativo: cadastre novos modelos, troque fotos e edite preços, cores e numerações da vitrine.'
              : 'Rasteirinhas delicadas e papetes anatômicas desenvolvidas para unir leveza, acabamento artesanal e conforto o dia todo.'}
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

      {/* Estrutura em 2 colunas: Palco do Carrossel (7 col) + Destaque Comercial ou Painel Admin (5 col) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* COLUNA ESQUERDA: Carrossel com deslize, setas, indicadores e miniaturas */}
        <div className="lg:col-span-7">
          {activeItem ? (
            <div className="space-y-4">
              {/* Moldura principal 4:3 */}
              <div
                onDragOver={isAdmin ? handleStageDragOver : undefined}
                onDragLeave={isAdmin ? handleStageDragLeave : undefined}
                onDrop={isAdmin ? handleStageDrop : undefined}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className={`relative touch-pan-y overflow-hidden rounded-xl border bg-[#f2ece4] transition-colors duration-150 ${
                  isAdmin && isDraggingOverStage
                    ? 'border-[#a66a3e] ring-2 ring-[#a66a3e]/30'
                    : 'border-[#e2d8cb]'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <SandalImage
                    src={activeItem.imageUrl}
                    alt={activeItem.name || 'Modelo Marygey Calçados'}
                    className={`h-full w-full ${
                      imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                    }`}
                  />
                </div>

                {/* Setas de navegação */}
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

                {isDraggingOverStage && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#2c2623]/65 text-white backdrop-blur-[2px]">
                    <UploadCloud className="mb-2 h-9 w-9" aria-hidden="true" />
                    <p className="text-base font-medium">
                      Solte as fotos aqui para adicionar ao catálogo
                    </p>
                  </div>
                )}
              </div>

              {/* Barra informativa do slide ativo + ajuste de foto + indicadores */}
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
                            className={`h-2.5 cursor-pointer rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                              isActive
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

              {/* Faixa de miniaturas */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#6b5f57]">
                  <span>{isAdmin ? 'Miniaturas do catálogo' : 'Destaques da coleção'}</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => batchInputRef.current?.click()}
                      className="cursor-pointer font-medium text-[#a66a3e] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                    >
                      + Enviar várias fotos de uma vez
                    </button>
                  )}
                </div>

                <div className="flex gap-3 overflow-x-auto pb-2">
                  {items.map((item, idx) => {
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectIndex(idx);
                          if (isAdmin) onChangePanelMode('edit');
                        }}
                        aria-label={`Selecionar ${item.name || `slide ${idx + 1}`}`}
                        className={`block h-18 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-[#f2ece4] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                          isActive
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
            /* Estado vazio — comercial para clientes ou instrutivo no modo admin */
            <div
              onDragOver={isAdmin ? handleStageDragOver : undefined}
              onDragLeave={isAdmin ? handleStageDragLeave : undefined}
              onDrop={isAdmin ? handleStageDrop : undefined}
              className={`flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors duration-150 ${
                isAdmin && isDraggingOverStage
                  ? 'border-[#a66a3e] bg-[#f5ebe1]'
                  : 'border-[#d8cbba] bg-[#f2ece4]/60'
              }`}
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#a66a3e] shadow-xs">
                <ImagePlus className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#2c2623]">
                {isAdmin
                  ? 'Cadastre o primeiro modelo da Marygey Calçados'
                  : 'Nova coleção chegando em breve'}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#6b5f57]">
                {isAdmin
                  ? 'Use o formulário ao lado para enviar a foto da sua rasteirinha ou papete, ou arraste várias fotos para cá.'
                  : 'Estamos preparando novos modelos de rasteirinhas e papetes. Acompanhe o @marygeycalcados ou fale com nossa equipe pelo WhatsApp.'}
              </p>
              {isAdmin && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onChangePanelMode('create');
                      newPhotoInputRef.current?.click();
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#a66a3e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Adicionar primeiro modelo</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRestoreExamples}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#d6c9b8] bg-white px-4 py-2.5 text-sm font-medium text-[#2c2623] transition-colors hover:bg-[#f2ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Carregar exemplos editáveis</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* COLUNA DIREITA: Card de compra comercial (público) OU Painel Admin (?admin=1) */}
        <div className="space-y-4 lg:col-span-5">
          {!isAdmin ? (
            activeItem ? (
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
                  Pix · Cartão de Crédito · Cartão de Débito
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
            )
          ) : (
            <>
              {/* Seletor de modo do painel administrativo (?admin=1) */}
              <div
                role="tablist"
                aria-label="Modo do painel de gerenciamento"
                className="grid grid-cols-2 gap-1 rounded-xl border border-[#e2d8cb] bg-[#f2ece4] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={panelMode === 'create'}
                  onClick={() => onChangePanelMode('create')}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                    panelMode === 'create'
                      ? 'bg-[#a66a3e] text-white shadow-xs'
                      : 'text-[#2c2623] hover:bg-white/60'
                  }`}
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Adicionar Novo Modelo</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={panelMode === 'edit'}
                  disabled={!activeItem}
                  onClick={() => onChangePanelMode('edit')}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                    panelMode === 'edit'
                      ? 'bg-white text-[#2c2623] shadow-xs'
                      : 'text-[#6b5f57] hover:text-[#2c2623]'
                  }`}
                >
                  <PencilLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Editar Slide Atual</span>
                </button>
              </div>

              {uploadError && (
                <p
                  role="alert"
                  className="rounded-lg border border-[#d8a48f] bg-[#fdf3ef] px-3.5 py-2.5 text-xs font-medium text-[#8a3a1e]"
                >
                  {uploadError}
                </p>
              )}

          {/* MODO 1: + ADICIONAR NOVO MODELO */}
          {panelMode === 'create' ? (
            <form
              onSubmit={handleCreateSubmit}
              className="rounded-xl border border-[#e2d8cb] bg-white p-5 sm:p-6"
            >
              <div className="mb-4 border-b border-[#efe7dc] pb-3.5">
                <h2 className="text-base font-semibold text-[#2c2623]">
                  Novo modelo para o catálogo
                </h2>
                <p className="mt-0.5 text-xs text-[#6b5f57]">
                  Envie a foto local e preencha os dados. Ao salvar, tudo é gravado no IndexedDB.
                </p>
              </div>

              <div className="space-y-4">
                {/* Upload da foto do novo modelo */}
                <div
                  onDragOver={handleNewPhotoDragOver}
                  onDragLeave={handleNewPhotoDragLeave}
                  onDrop={handleNewPhotoDrop}
                  className={`rounded-xl border-2 border-dashed p-4 transition-colors ${
                    isDraggingOverNewPhoto
                      ? 'border-[#a66a3e] bg-[#f5ebe1]'
                      : 'border-[#d6c8b6] bg-[#faf8f5]'
                  }`}
                >
                  {newPreviewUrl ? (
                    <div className="flex items-center gap-3.5">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-[#e2d8cb] bg-[#f2ece4]">
                        <SandalImage
                          src={newPreviewUrl}
                          alt="Prévia do novo modelo"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-[#2c2623]">
                          {newFile?.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6b5f57]">
                          Foto pronta para salvar no banco local.
                        </p>
                        <button
                          type="button"
                          onClick={() => newPhotoInputRef.current?.click()}
                          className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#a66a3e] hover:underline"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Escolher outra foto</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center py-2 text-center">
                      <UploadCloud className="mb-2 h-7 w-7 text-[#a66a3e]" aria-hidden="true" />
                      <p className="text-xs font-medium text-[#2c2623]">
                        Arraste a foto do calçado aqui ou selecione do dispositivo
                      </p>
                      <button
                        type="button"
                        onClick={() => newPhotoInputRef.current?.click()}
                        className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-[#2c2623] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#433a35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                      >
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        <span>Escolher foto local</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Nome */}
                <div>
                  <label
                    htmlFor="new-sandal-name"
                    className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                  >
                    Nome do modelo
                  </label>
                  <input
                    ref={newNameInputRef}
                    id="new-sandal-name"
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex.: Rasteirinha Pérola Areia"
                    className="w-full rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2.5 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                  />
                </div>

                {/* Categoria e Preço */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#2c2623]">
                      Categoria
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Categoria do novo modelo"
                      className="grid grid-cols-2 gap-1 rounded-lg bg-[#f2ece4] p-1"
                    >
                      {categories.map((cat) => {
                        const selected = newCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setNewCategory(cat)}
                            className={`min-h-[38px] cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                              selected
                                ? 'bg-white text-[#2c2623] shadow-xs'
                                : 'text-[#6b5f57] hover:text-[#2c2623]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="new-sandal-price"
                      className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                    >
                      Preço (R$)
                    </label>
                    <input
                      id="new-sandal-price"
                      type="text"
                      inputMode="decimal"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="Ex.: 149,90"
                      className="tabular-nums w-full rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2.5 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                    />
                  </div>
                </div>

                {/* Cores disponíveis */}
                <div>
                  <label
                    htmlFor="new-sandal-colors"
                    className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                  >
                    Cores disponíveis
                  </label>
                  <input
                    id="new-sandal-colors"
                    type="text"
                    value={newColors}
                    onChange={(e) => setNewColors(e.target.value)}
                    placeholder="Ex.: Caramelo, Areia, Off-white"
                    className="w-full rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2.5 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                  />
                </div>

                {/* Numerações disponíveis */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#2c2623]">
                    Numerações disponíveis
                  </span>
                  {renderSizeSelector(newSizes, setNewSizes)}
                </div>

                {/* Descrição */}
                <div>
                  <label
                    htmlFor="new-sandal-notes"
                    className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                  >
                    Descrição e detalhes
                  </label>
                  <textarea
                    id="new-sandal-notes"
                    rows={2}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Ex.: Palmilha anatômica macia, tiras em couro legítimo."
                    className="w-full resize-y rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-[#d8a48f] bg-[#fdf3ef] px-3 py-2 text-xs font-medium text-[#8a3a1e]"
                  >
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isProcessingUpload}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#a66a3e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8c5630] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isProcessingUpload ? 'Salvando no navegador...' : 'Salvar modelo no catálogo'}
                  </span>
                </button>
              </div>
            </form>
          ) : activeItem ? (
            /* MODO 2: EDITAR SLIDE ATUAL */
            <div className="rounded-xl border border-[#e2d8cb] bg-white p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#efe7dc] pb-3.5">
                <div>
                  <h2 className="text-base font-semibold text-[#2c2623]">
                    Editar modelo selecionado
                  </h2>
                  <p className="text-xs text-[#6b5f57]">
                    Salvo automaticamente no IndexedDB a cada alteração.
                  </p>
                </div>
                <span className="tabular-nums text-xs font-medium text-[#6b5f57]">
                  Slide {safeIndex + 1}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="sandal-name"
                    className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                  >
                    Nome do modelo
                  </label>
                  <input
                    ref={editNameInputRef}
                    id="sandal-name"
                    type="text"
                    value={activeItem.name}
                    onChange={(e) => onUpdateItem(activeItem.id, { name: e.target.value })}
                    placeholder="Ex.: Rasteirinha Solare Caramelo"
                    className="w-full rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2.5 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#2c2623]">
                      Categoria
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Categoria do calçado"
                      className="grid grid-cols-2 gap-1 rounded-lg bg-[#f2ece4] p-1"
                    >
                      {categories.map((cat) => {
                        const selected = activeItem.category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => onUpdateItem(activeItem.id, { category: cat })}
                            className={`min-h-[38px] cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                              selected
                                ? 'bg-white text-[#2c2623] shadow-xs'
                                : 'text-[#6b5f57] hover:text-[#2c2623]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sandal-price"
                      className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                    >
                      Preço (R$)
                    </label>
                    <input
                      id="sandal-price"
                      type="text"
                      inputMode="decimal"
                      value={activeItem.price}
                      onChange={(e) => onUpdateItem(activeItem.id, { price: e.target.value })}
                      placeholder="Ex.: 149,90"
                      className="tabular-nums w-full rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2.5 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sandal-colors"
                    className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                  >
                    Cores disponíveis
                  </label>
                  <input
                    id="sandal-colors"
                    type="text"
                    value={activeItem.colors}
                    onChange={(e) => onUpdateItem(activeItem.id, { colors: e.target.value })}
                    placeholder="Ex.: Caramelo, Areia, Off-white"
                    className="w-full rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2.5 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#2c2623]">
                    Numerações disponíveis
                  </span>
                  {renderSizeSelector(activeItem.sizes, (nextSizes) =>
                    onUpdateItem(activeItem.id, { sizes: nextSizes })
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sandal-notes"
                    className="mb-1.5 block text-xs font-medium text-[#2c2623]"
                  >
                    Descrição
                  </label>
                  <textarea
                    id="sandal-notes"
                    rows={2}
                    value={activeItem.notes}
                    onChange={(e) => onUpdateItem(activeItem.id, { notes: e.target.value })}
                    placeholder="Detalhes do material, palmilha, acabamento..."
                    className="w-full resize-y rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2 text-sm leading-relaxed text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20"
                  />
                </div>

                {/* Ações do slide: Trocar imagem ou Excluir modelo (com confirmação) */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#efe7dc] pt-4">
                  <button
                    type="button"
                    disabled={isProcessingUpload}
                    onClick={() => replaceInputRef.current?.click()}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#d9cdbf] bg-[#faf8f5] px-3.5 py-2 text-xs font-medium text-[#2c2623] transition-colors hover:bg-[#f2ece4] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Trocar imagem</span>
                  </button>

                  {confirmingDeleteId !== activeItem.id ? (
                    <button
                      type="button"
                      onClick={() => setConfirmingDeleteId(activeItem.id)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#e8cdc4] bg-[#fdf6f3] px-3.5 py-2 text-xs font-medium text-[#8a3a1e] transition-colors hover:bg-[#f9e8e2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8a3a1e]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Excluir modelo</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg border border-[#d8a48f] bg-[#fdf3ef] px-2.5 py-1">
                      <span className="text-xs font-medium text-[#8a3a1e]">Excluir mesmo?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveItem(activeItem.id);
                          setConfirmingDeleteId(null);
                        }}
                        className="min-h-[30px] cursor-pointer rounded-md bg-[#8a3a1e] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#702d15]"
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDeleteId(null)}
                        className="min-h-[30px] cursor-pointer rounded-md bg-white px-2.5 py-1 text-xs font-medium text-[#2c2623] hover:bg-[#f2ece4]"
                      >
                        Não
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#e2d8cb] bg-white p-6 text-sm text-[#6b5f57]">
              Nenhum modelo selecionado. Clique em <strong>Adicionar Novo Modelo</strong> acima
              para cadastrar uma rasteirinha ou papete.
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
