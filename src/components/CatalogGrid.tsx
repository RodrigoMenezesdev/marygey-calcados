import { Download, Eye, MessageCircle, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import { buildWhatsAppOrderUrl, formatPriceBRL } from '../data/initialSandals';
import { CategoryFilter, SandalItem } from '../types/sandal';
import { SandalImage } from './SandalImage';

interface CatalogGridProps {
  items: SandalItem[];
  isAdmin: boolean;
  activeFilter: CategoryFilter;
  onChangeFilter: (filter: CategoryFilter) => void;
  searchQuery: string;
  onChangeSearch: (query: string) => void;
  onQuickView: (item: SandalItem) => void;
  onEditInCarousel: (itemId: string) => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (file: File) => Promise<void>;
  onClearAll: () => Promise<void>;
  onRestoreExamples: () => Promise<void>;
  isExportingBackup: boolean;
  backupMessage: string | null;
}

/**
 * Vitrine da coleção Marygey Calçados com filtros por categoria e busca.
 * Os botões de edição e a seção de Backup (JSON) aparecem apenas no modo ?admin=1.
 */
export function CatalogGrid({
  items,
  isAdmin,
  activeFilter,
  onChangeFilter,
  searchQuery,
  onChangeSearch,
  onQuickView,
  onEditInCarousel,
  onExportBackup,
  onImportBackup,
  onClearAll,
  onRestoreExamples,
  isExportingBackup,
  backupMessage,
}: CatalogGridProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const filterTabs: { label: CategoryFilter; count: number }[] = [
    { label: 'Todos', count: items.length },
    {
      label: 'Rasteirinhas',
      count: items.filter((item) => item.category === 'Rasteirinha').length,
    },
    {
      label: 'Papetes',
      count: items.filter((item) => item.category === 'Papete').length,
    },
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredItems = items.filter((item) => {
    const matchesCategory =
      activeFilter === 'Todos' ||
      (activeFilter === 'Rasteirinhas' && item.category === 'Rasteirinha') ||
      (activeFilter === 'Papetes' && item.category === 'Papete');

    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;

    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.colors.toLowerCase().includes(normalizedQuery) ||
      item.sizes.toLowerCase().includes(normalizedQuery) ||
      item.notes.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleImportChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await onImportBackup(file);
      event.target.value = '';
    }
  };

  return (
    <section id="vitrine" className="border-t border-[#e2d8cb] py-12 sm:py-14">
      {/* Cabeçalho e filtros da vitrine */}
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#2c2623] sm:text-3xl">
            Nossa Coleção
          </h2>
          <p className="mt-1.5 text-sm text-[#6b5f57]">
            Clique em qualquer modelo para escolher cor, numeração e fazer seu pedido pelo WhatsApp.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Filtro segmentado: Todos / Rasteirinhas / Papetes */}
          <div
            role="tablist"
            aria-label="Filtrar coleção por categoria"
            className="inline-flex items-center gap-1 rounded-lg bg-[#f2ece4] p-1"
          >
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.label;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeFilter(tab.label)}
                  className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e] ${
                    isActive
                      ? 'bg-white text-[#2c2623] shadow-xs'
                      : 'text-[#6b5f57] hover:text-[#2c2623]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums text-[11px] text-[#8d7f74]">({tab.count})</span>
                </button>
              );
            })}
          </div>

          {/* Busca rápida por nome, cor ou numeração */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8d7f74]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Buscar modelo, cor ou nº..."
              aria-label="Buscar modelo, cor ou numeração na coleção"
              className="min-h-[42px] w-full rounded-lg border border-[#d9cdbf] bg-white pr-3.5 pl-9 text-sm text-[#2c2623] placeholder:text-[#9c8e82] focus:border-[#a66a3e] focus:outline-none focus:ring-2 focus:ring-[#a66a3e]/20 sm:w-56"
            />
          </div>
        </div>
      </div>

      {/* Grade de produtos */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#e2d8cb] bg-white transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-sm"
            >
              {/* Foto clicável para visualização ampliada */}
              <button
                type="button"
                onClick={() => onQuickView(item)}
                className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#f2ece4] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#a66a3e]"
                aria-label={`Ver detalhes de ${item.name || 'modelo Marygey Calçados'}`}
              >
                <SandalImage
                  src={item.imageUrl}
                  alt={item.name || 'Sandália Marygey Calçados'}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>

              <div className="flex flex-1 flex-col p-5">
                {/* Metadados limpos sem pílulas */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6b5f57]">
                  <span className="font-medium uppercase tracking-wider text-[#a66a3e]">
                    {item.category}
                  </span>
                  {item.colors && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.colors}</span>
                    </>
                  )}
                </div>

                <h3 className="mt-1.5 line-clamp-1 text-base font-semibold text-[#2c2623]">
                  {item.name.trim() || 'Modelo exclusivo'}
                </h3>

                {item.sizes && (
                  <p className="tabular-nums mt-1 text-xs text-[#6b5f57]">
                    Numerações: {item.sizes}
                  </p>
                )}

                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[#6b5f57]">
                  {item.notes.trim() || 'Conforto anatômico e acabamento leve para o dia a dia.'}
                </p>

                <div className="mt-4 space-y-3 border-t border-[#f0e8de] pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular-nums text-[15px] font-semibold text-[#2c2623]">
                      {formatPriceBRL(item.price)}
                    </span>

                    <div className="flex items-center gap-3">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onEditInCarousel(item.id)}
                          className="cursor-pointer text-xs font-medium text-[#6b5f57] transition-colors hover:text-[#2c2623] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                        >
                          Editar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickView(item)}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#a66a3e] transition-colors hover:text-[#8c5630] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ver detalhes</span>
                      </button>
                    </div>
                  </div>

                  <a
                    href={buildWhatsAppOrderUrl(item)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[#256d49] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1e5a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#256d49]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Pedir pelo WhatsApp</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#e2d8cb] bg-[#f2ece4]/50 px-6 py-12 text-center">
          <p className="font-display text-xl font-medium text-[#2c2623]">
            Nenhum modelo encontrado nesta seleção
          </p>
          <p className="mt-1.5 text-sm text-[#6b5f57]">
            {items.length === 0
              ? isAdmin
                ? 'Adicione seus modelos no painel acima ou restaure os exemplos iniciais.'
                : 'Em breve novos modelos estarão disponíveis nesta coleção.'
              : 'Altere o filtro de categoria ou limpe a busca para visualizar todos os modelos.'}
          </p>
          {items.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onChangeFilter('Todos');
                onChangeSearch('');
              }}
              className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-[#d9cdbf] bg-white px-4 py-2 text-xs font-medium text-[#2c2623] transition-colors hover:bg-[#f2ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
            >
              Mostrar todos os modelos
            </button>
          ) : (
            isAdmin && (
              <button
                type="button"
                onClick={() => void onRestoreExamples()}
                className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#a66a3e] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restaurar exemplos iniciais</span>
              </button>
            )
          )}
        </div>
      )}

      {/* Seção de Backup JSON e gerenciamento — visível apenas com ?admin=1 */}
      {isAdmin && (
        <div
          id="backup"
          className="mt-12 rounded-xl border border-[#e2d8cb] bg-[#f2ece4]/70 p-6 sm:p-7"
        >
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportChange}
            className="sr-only"
            aria-label="Importar arquivo de backup JSON"
          />

          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h3 className="font-display text-xl font-semibold text-[#2c2623]">
                Backup e transferência entre dispositivos
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#6b5f57]">
                Seus modelos e fotos já ficam salvos no banco local deste navegador. Exporte um
                arquivo de backup para transferir o catálogo entre computador e celular ou guardar
                uma cópia de segurança.
              </p>
              {backupMessage && (
                <p className="mt-2 text-xs font-medium text-[#8c5630]" role="status">
                  {backupMessage}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void onExportBackup()}
                disabled={items.length === 0 || isExportingBackup}
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#2c2623] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#433a35] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{isExportingBackup ? 'Gerando backup...' : 'Exportar Backup (JSON)'}</span>
              </button>

              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#d6c8b6] bg-white px-4 py-2 text-xs font-medium text-[#2c2623] transition-colors hover:bg-[#faf8f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Importar Backup</span>
              </button>

              <button
                type="button"
                onClick={() => void onRestoreExamples()}
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#d6c8b6] bg-white px-4 py-2 text-xs font-medium text-[#2c2623] transition-colors hover:bg-[#faf8f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restaurar exemplos</span>
              </button>

              {!confirmingClear ? (
                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => setConfirmingClear(true)}
                  className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#e5c9bf] bg-[#fdf6f3] px-4 py-2 text-xs font-medium text-[#8a3a1e] transition-colors hover:bg-[#f9e8e2] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8a3a1e]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Limpar catálogo</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-[#d8a48f] bg-[#fdf3ef] px-2.5 py-1">
                  <span className="text-xs font-medium text-[#8a3a1e]">Apagar tudo?</span>
                  <button
                    type="button"
                    onClick={() => {
                      void onClearAll();
                      setConfirmingClear(false);
                    }}
                    className="min-h-[32px] cursor-pointer rounded-md bg-[#8a3a1e] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#702d15]"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingClear(false)}
                    className="min-h-[32px] cursor-pointer rounded-md bg-white px-2.5 py-1 text-xs font-medium text-[#2c2623] hover:bg-[#f2ece4]"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
