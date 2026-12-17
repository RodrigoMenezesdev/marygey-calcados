import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CarouselStudio,
  NewSandalPayload,
  StudioPanelMode,
} from './components/CarouselStudio';
import { CatalogGrid } from './components/CatalogGrid';
import { Header } from './components/Header';
import { QuickViewModal } from './components/QuickViewModal';
import {
  buildNameFromFile,
  dataUrlToBlob,
  EXAMPLE_IMAGE_BY_ID,
  INITIAL_SANDALS,
  isValidImageFile,
  LEGACY_LOCALSTORAGE_KEY,
  optimizeImageFileToBlob,
  sandalImageToDataUrl,
} from './data/initialSandals';
import {
  clearSandalsInDb,
  deleteSandalFromDb,
  getAllSandalsFromDb,
  isCatalogInitializedInDb,
  replaceAllSandalsInDb,
  saveSandalToDb,
} from './db/indexedDb';
import {
  CategoryFilter,
  SandalBackupEntry,
  SandalCategory,
  SandalItem,
} from './types/sandal';

/* ==========================================================================
   MARYGEY CALÇADOS — APLICAÇÃO PRINCIPAL COM INDEXEDDB
   Todas as criações, fotos enviadas, edições e exclusões são gravadas
   diretamente no IndexedDB (src/db/indexedDb.ts) para persistência real.
   ========================================================================== */

export default function App() {
  const [isAdmin] = useState<boolean>(
    () => new URLSearchParams(window.location.search).get('admin') === '1'
  );
  const [items, setItems] = useState<SandalItem[]>([]);
  const [isLoadingDb, setIsLoadingDb] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [panelMode, setPanelMode] = useState<StudioPanelMode>('edit');
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickViewItem, setQuickViewItem] = useState<SandalItem | null>(null);

  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const newNameInputRef = useRef<HTMLInputElement>(null);
  const editNameInputRef = useRef<HTMLInputElement>(null);

  // Carrega os modelos salvos no IndexedDB ao abrir a página
  useEffect(() => {
    let cancelled = false;

    async function hydrateFromIndexedDb() {
      try {
        const initialized = await isCatalogInitializedInDb();

        if (initialized) {
          const saved = await getAllSandalsFromDb();
          const seedById = new Map(INITIAL_SANDALS.map((seed) => [seed.id, seed]));

          const normalized = saved.map((entry) => {
            const seed = seedById.get(entry.id);
            const freshExampleImg = EXAMPLE_IMAGE_BY_ID.get(entry.id);
            const mergedPaymentUrl =
              entry.paymentUrl?.trim() || (entry.isExample ? seed?.paymentUrl?.trim() : '') || '';

            if (!entry.imageBlob && freshExampleImg && entry.imageUrl.startsWith('/src/assets/')) {
              return { ...entry, paymentUrl: mergedPaymentUrl, imageUrl: freshExampleImg };
            }
            return { ...entry, paymentUrl: mergedPaymentUrl };
          });

          if (!cancelled) {
            setItems(normalized);
            if (normalized.length === 0) setPanelMode('create');
          }
          return;
        }

        // Primeiro acesso ao IndexedDB: verifica se há dados antigos no localStorage para migrar
        let migratedItems: SandalItem[] | null = null;
        try {
          const legacyRaw = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
          if (legacyRaw) {
            const parsed: unknown = JSON.parse(legacyRaw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              migratedItems = await Promise.all(
                parsed
                  .filter(
                    (entry): entry is Record<string, unknown> =>
                      Boolean(entry && typeof entry === 'object')
                  )
                  .map(async (entry, idx): Promise<SandalItem> => {
                    const rawUrl = typeof entry.imageUrl === 'string' ? entry.imageUrl : '';
                    const blob = rawUrl.startsWith('data:')
                      ? await dataUrlToBlob(rawUrl)
                      : undefined;
                    const id = typeof entry.id === 'string' ? entry.id : `mig-${Date.now()}-${idx}`;
                    const freshExampleImg = EXAMPLE_IMAGE_BY_ID.get(id);
                    const finalUrl = blob
                      ? URL.createObjectURL(blob)
                      : freshExampleImg && rawUrl.startsWith('/src/assets/')
                        ? freshExampleImg
                        : rawUrl;

                    return {
                      id,
                      name: typeof entry.name === 'string' ? entry.name : `Modelo ${idx + 1}`,
                      category: entry.category === 'Papete' ? 'Papete' : 'Rasteirinha',
                      price: typeof entry.price === 'string' ? entry.price : '',
                      colors: typeof entry.colors === 'string' ? entry.colors : '',
                      sizes: typeof entry.sizes === 'string' ? entry.sizes : '34 ao 40',
                      notes: typeof entry.notes === 'string' ? entry.notes : '',
                      paymentUrl: typeof entry.paymentUrl === 'string' ? entry.paymentUrl : '',
                      imageUrl: finalUrl,
                      imageBlob: blob,
                      fileName: typeof entry.fileName === 'string' ? entry.fileName : undefined,
                      sortOrder: idx,
                      isExample: Boolean(entry.isExample),
                      updatedAt:
                        typeof entry.updatedAt === 'string'
                          ? entry.updatedAt
                          : new Date().toISOString(),
                    };
                  })
              );
            }
          }
        } catch {
          migratedItems = null;
        }

        const initialSeed = migratedItems ?? INITIAL_SANDALS;
        await replaceAllSandalsInDb(initialSeed);

        if (!cancelled) {
          setItems(initialSeed);
          if (initialSeed.length === 0) setPanelMode('create');
        }
      } catch {
        // Fallback em memória caso o navegador bloqueie IndexedDB (ex.: aba privada restrita)
        if (!cancelled) {
          setItems(INITIAL_SANDALS);
          setBackupMessage(
            'Não foi possível acessar o IndexedDB neste navegador. Use Exportar Backup para salvar seus dados.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDb(false);
        }
      }
    }

    void hydrateFromIndexedDb();
    return () => {
      cancelled = true;
    };
  }, []);

  // Limpa mensagens temporárias após alguns segundos
  useEffect(() => {
    if (!backupMessage) return;
    const timer = window.setTimeout(() => setBackupMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [backupMessage]);

  const handleNewModelClick = () => {
    setPanelMode('create');
    document.getElementById('carrossel')?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => {
      newNameInputRef.current?.focus();
    }, 260);
  };

  // Cria um novo modelo completo e grava imediatamente no IndexedDB
  const handleCreateModel = useCallback(
    async (payload: NewSandalPayload) => {
      setUploadError(null);
      setIsProcessingUpload(true);

      try {
        const { blob, previewUrl } = await optimizeImageFileToBlob(payload.file);
        const nextOrder =
          items.length > 0 ? Math.max(...items.map((item) => item.sortOrder)) + 1 : 0;

        const newItem: SandalItem = {
          id: `modelo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: payload.name || buildNameFromFile(payload.file.name, items.length + 1),
          category: payload.category,
          price: payload.price,
          colors: payload.colors,
          sizes: payload.sizes,
          notes: payload.notes,
          paymentUrl: payload.paymentUrl,
          imageUrl: previewUrl,
          imageBlob: blob,
          fileName: payload.file.name,
          sortOrder: nextOrder,
          isExample: false,
          updatedAt: new Date().toISOString(),
        };

        await saveSandalToDb(newItem, nextOrder);

        setItems((prev) => {
          const updated = [...prev, newItem];
          setActiveIndex(updated.length - 1);
          return updated;
        });

        setBackupMessage(`"${newItem.name}" salvo permanentemente no navegador.`);
      } catch {
        setUploadError('Não foi possível salvar a imagem no IndexedDB.');
      } finally {
        setIsProcessingUpload(false);
      }
    },
    [items]
  );

  // Adiciona várias fotos de uma vez ao carrossel e salva cada uma no IndexedDB
  const handleAddBatchFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      const imageFiles = files.filter(isValidImageFile);

      if (imageFiles.length === 0) {
        setUploadError(
          'Selecione arquivos de imagem válidos (JPG, PNG, WebP, GIF ou similar).'
        );
        return;
      }

      setUploadError(null);
      setIsProcessingUpload(true);

      try {
        const baseOrder =
          items.length > 0 ? Math.max(...items.map((item) => item.sortOrder)) + 1 : 0;
        const currentCount = items.length;

        const settled = await Promise.allSettled(
          imageFiles.map(async (file, i): Promise<SandalItem> => {
            const { blob, previewUrl } = await optimizeImageFileToBlob(file);
            const inferredCategory: SandalCategory = file.name.toLowerCase().includes('papete')
              ? 'Papete'
              : 'Rasteirinha';

            const item: SandalItem = {
              id: `modelo-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
              name: buildNameFromFile(file.name, currentCount + i + 1),
              category: inferredCategory,
              price: '',
              colors: '',
              sizes: '34, 35, 36, 37, 38, 39',
              notes: '',
              paymentUrl: '',
              imageUrl: previewUrl,
              imageBlob: blob,
              fileName: file.name,
              sortOrder: baseOrder + i,
              isExample: false,
              updatedAt: new Date().toISOString(),
            };

            await saveSandalToDb(item, item.sortOrder);
            return item;
          })
        );

        const createdItems: SandalItem[] = [];
        const failedNames: string[] = [];

        settled.forEach((result, idx) => {
          if (result.status === 'fulfilled') {
            createdItems.push(result.value);
          } else {
            failedNames.push(imageFiles[idx].name);
          }
        });

        if (createdItems.length > 0) {
          setItems((prev) => {
            const updated = [...prev, ...createdItems];
            setActiveIndex(prev.length);
            return updated;
          });
          setPanelMode('edit');
          setBackupMessage(
            `${createdItems.length} ${
              createdItems.length === 1 ? 'modelo salvo' : 'modelos salvos'
            } no IndexedDB.`
          );
        }

        if (failedNames.length > 0) {
          setUploadError(`Não foi possível carregar: ${failedNames.join(', ')}.`);
        }
      } finally {
        setIsProcessingUpload(false);
      }
    },
    [items]
  );

  // Troca a foto de um modelo existente e grava o novo Blob no IndexedDB na hora
  const handleReplaceImage = useCallback(async (id: string, file: File) => {
    if (!isValidImageFile(file)) {
      setUploadError('Escolha um arquivo de imagem válido para trocar a foto.');
      return;
    }

    setUploadError(null);
    setIsProcessingUpload(true);

    try {
      const { blob, previewUrl } = await optimizeImageFileToBlob(file);

      let updatedItem: SandalItem | null = null;
      let updatedIndex = 0;

      setItems((prev) =>
        prev.map((item, idx) => {
          if (item.id !== id) return item;
          if (item.imageUrl.startsWith('blob:')) {
            URL.revokeObjectURL(item.imageUrl);
          }
          updatedItem = {
            ...item,
            imageUrl: previewUrl,
            imageBlob: blob,
            fileName: file.name,
            isExample: false,
            updatedAt: new Date().toISOString(),
          };
          updatedIndex = idx;
          return updatedItem;
        })
      );

      if (updatedItem) {
        await saveSandalToDb(updatedItem, updatedIndex);
        setBackupMessage('Foto atualizada e salva permanentemente no IndexedDB.');
      }
    } catch {
      setUploadError('Não foi possível salvar a nova foto no IndexedDB.');
    } finally {
      setIsProcessingUpload(false);
    }
  }, []);

  // Edita campos de texto/categoria/tamanhos e persiste no IndexedDB imediatamente
  const handleUpdateItem = useCallback((id: string, patch: Partial<SandalItem>) => {
    setItems((prev) => {
      let modified: SandalItem | null = null;
      let modifiedIndex = 0;

      const next = prev.map((item, idx) => {
        if (item.id !== id) return item;
        modified = {
          ...item,
          ...patch,
          isExample: false,
          updatedAt: new Date().toISOString(),
        };
        modifiedIndex = idx;
        return modified;
      });

      if (modified) {
        void saveSandalToDb(modified, modifiedIndex);
      }
      return next;
    });
  }, []);

  // Exclui o modelo do estado e do IndexedDB
  const handleRemoveItem = useCallback((id: string) => {
    setItems((prev) => {
      const removedIndex = prev.findIndex((item) => item.id === id);
      const removedItem = removedIndex !== -1 ? prev[removedIndex] : null;
      if (removedItem && removedItem.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(removedItem.imageUrl);
      }

      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) {
        setActiveIndex(0);
        setPanelMode('create');
      } else if (removedIndex !== -1) {
        setActiveIndex((current) => {
          if (current >= next.length) return next.length - 1;
          if (removedIndex < current) return Math.max(0, current - 1);
          return current;
        });
      }
      return next;
    });

    void deleteSandalFromDb(id);
    setBackupMessage('Modelo removido do catálogo.');
  }, []);

  const handleEditInCarousel = useCallback(
    (itemId: string) => {
      const targetIndex = items.findIndex((item) => item.id === itemId);
      if (targetIndex === -1) return;

      setActiveIndex(targetIndex);
      setPanelMode('edit');
      document.getElementById('carrossel')?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => {
        editNameInputRef.current?.focus();
      }, 280);
    },
    [items]
  );

  // Exporta todos os dados + imagens em Data URL para um arquivo Backup JSON portátil
  const handleExportBackup = useCallback(async () => {
    setIsExportingBackup(true);
    try {
      const serializedModels: SandalBackupEntry[] = await Promise.all(
        items.map(async (item, idx) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          colors: item.colors,
          sizes: item.sizes,
          notes: item.notes,
          paymentUrl: item.paymentUrl,
          imageDataUrl: await sandalImageToDataUrl(item),
          fileName: item.fileName,
          sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx,
          isExample: item.isExample,
          updatedAt: item.updatedAt,
        }))
      );

      const payload = {
        loja: 'Marygey Calçados',
        segmento: 'Rasteirinhas e Papetes Femininas',
        exportadoEm: new Date().toISOString(),
        totalModelos: serializedModels.length,
        modelos: serializedModels,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `marygey-calcados-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setBackupMessage('Backup (JSON) exportado com todas as fotos e informações.');
    } catch {
      setBackupMessage('Não foi possível gerar o arquivo de backup JSON.');
    } finally {
      setIsExportingBackup(false);
    }
  }, [items]);

  // Importa Backup JSON e grava todos os modelos + Blobs de foto no IndexedDB
  const handleImportBackup = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed &&
            typeof parsed === 'object' &&
            Array.isArray((parsed as { modelos?: unknown }).modelos)
          ? (parsed as { modelos: unknown[] }).modelos
          : null;

      if (!list) {
        setBackupMessage('Arquivo inválido. Selecione um backup JSON da Marygey Calçados.');
        return;
      }

      const importedItems: SandalItem[] = (
        await Promise.all(
          list
            .filter((entry): entry is Record<string, unknown> =>
              Boolean(entry && typeof entry === 'object')
            )
            .map(async (entry, idx): Promise<SandalItem | null> => {
              const rawImage =
                typeof entry.imageDataUrl === 'string'
                  ? entry.imageDataUrl
                  : typeof entry.imageUrl === 'string'
                    ? entry.imageUrl
                    : '';

              if (!rawImage) return null;

              const blob = rawImage.startsWith('data:') ? await dataUrlToBlob(rawImage) : undefined;
              const displayUrl = blob ? URL.createObjectURL(blob) : rawImage;

              return {
                id: typeof entry.id === 'string' ? entry.id : `backup-${Date.now()}-${idx}`,
                name: typeof entry.name === 'string' ? entry.name : `Modelo ${idx + 1}`,
                category: (entry.category === 'Papete'
                  ? 'Papete'
                  : 'Rasteirinha') as SandalCategory,
                price: typeof entry.price === 'string' ? entry.price : '',
                colors: typeof entry.colors === 'string' ? entry.colors : '',
                sizes: typeof entry.sizes === 'string' ? entry.sizes : '34 ao 40',
                notes: typeof entry.notes === 'string' ? entry.notes : '',
                paymentUrl: typeof entry.paymentUrl === 'string' ? entry.paymentUrl : '',
                imageUrl: displayUrl,
                imageBlob: blob,
                fileName: typeof entry.fileName === 'string' ? entry.fileName : undefined,
                sortOrder: typeof entry.sortOrder === 'number' ? entry.sortOrder : idx,
                isExample: Boolean(entry.isExample),
                updatedAt:
                  typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
              };
            })
        )
      ).filter((item): item is SandalItem => item !== null);

      if (importedItems.length === 0) {
        setBackupMessage('Nenhum modelo válido foi encontrado neste backup.');
        return;
      }

      await replaceAllSandalsInDb(importedItems);
      setItems(importedItems);
      setActiveIndex(0);
      setPanelMode('edit');
      setActiveFilter('Todos');
      setSearchQuery('');
      setBackupMessage(`${importedItems.length} modelos importados e salvos no IndexedDB.`);
    } catch {
      setBackupMessage('Não foi possível ler o arquivo de backup selecionado.');
    }
  }, []);

  const handleClearAll = useCallback(async () => {
    items.forEach((item) => {
      if (item.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.imageUrl);
      }
    });
    await clearSandalsInDb();
    setItems([]);
    setActiveIndex(0);
    setQuickViewItem(null);
    setPanelMode('create');
    setBackupMessage('Catálogo limpo no IndexedDB.');
  }, [items]);

  const handleRestoreExamples = useCallback(async () => {
    await replaceAllSandalsInDb(INITIAL_SANDALS);
    setItems(INITIAL_SANDALS);
    setActiveIndex(0);
    setPanelMode('edit');
    setActiveFilter('Todos');
    setSearchQuery('');
    setUploadError(null);
    setBackupMessage('Modelos iniciais de exemplo restaurados no IndexedDB.');
  }, []);

  return (
    <div id="topo" className="min-h-screen bg-[#faf8f5] text-[#2c2623]">
      <Header isAdmin={isAdmin} onNewModelClick={handleNewModelClick} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {isLoadingDb ? (
          <section className="py-12">
            <div className="h-[420px] animate-pulse rounded-xl border border-[#e2d8cb] bg-[#f2ece4]/70" />
          </section>
        ) : (
          <>
            {/* Seção 1: Carrossel Principal + Destaque Comercial (ou Painel Admin com ?admin=1) */}
            <CarouselStudio
              items={items}
              isAdmin={isAdmin}
              activeIndex={activeIndex}
              onSelectIndex={setActiveIndex}
              onQuickView={setQuickViewItem}
              panelMode={panelMode}
              onChangePanelMode={setPanelMode}
              onCreateModel={handleCreateModel}
              onAddBatchFiles={handleAddBatchFiles}
              onReplaceImage={handleReplaceImage}
              onUpdateItem={handleUpdateItem}
              onRemoveItem={handleRemoveItem}
              onRestoreExamples={() => void handleRestoreExamples()}
              isProcessingUpload={isProcessingUpload}
              uploadError={uploadError}
              newNameInputRef={newNameInputRef}
              editNameInputRef={editNameInputRef}
            />

            {/* Seção 2: Vitrine da Coleção + Filtros (e Backup JSON apenas com ?admin=1) */}
            <CatalogGrid
              items={items}
              isAdmin={isAdmin}
              activeFilter={activeFilter}
              onChangeFilter={setActiveFilter}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              onQuickView={setQuickViewItem}
              onEditInCarousel={handleEditInCarousel}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onClearAll={handleClearAll}
              onRestoreExamples={handleRestoreExamples}
              isExportingBackup={isExportingBackup}
              backupMessage={backupMessage}
            />
          </>
        )}

        {/* Seção 3: Sobre a Marygey Calçados */}
        <section id="sobre" className="border-t border-[#e2d8cb] py-12 sm:py-14">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
            <div className="md:col-span-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#a66a3e]">
                Curadoria Marygey Calçados
              </p>
              <h2 className="font-display mt-2 text-2xl font-semibold text-[#2c2623] sm:text-3xl">
                Leveza, conforto e tons atemporais para cada passo
              </h2>
            </div>

            <div className="space-y-4 text-sm leading-relaxed text-[#6b5f57] sm:text-base md:col-span-7">
              <p>
                A Marygey Calçados desenvolve e seleciona rasteirinhas e papetes femininas pensadas
                para unir praticidade, palmilha macia e uma cartela elegante em off-white, areia,
                caramelo e marrom escuro. Cada modelo é escolhido para acompanhar a rotina com
                conforto e estilo duradouro.
              </p>
              <p>
                Quer conferir novidades, montar sua seleção ou falar com a equipe? Acompanhe nosso
                Instagram oficial{' '}
                <a
                  href="https://www.instagram.com/marygeycalcados/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#a66a3e] underline underline-offset-4 transition-colors hover:text-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                >
                  @marygeycalcados
                </a>{' '}
                ou envie um e-mail para{' '}
                <a
                  href="mailto:marygeycalcados@gmail.com"
                  className="font-medium text-[#a66a3e] underline underline-offset-4 transition-colors hover:text-[#8c5630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
                >
                  marygeycalcados@gmail.com
                </a>
                .
              </p>
              {isAdmin && (
                <p>
                  Modo administração (?admin=1): todas as alterações ficam salvas automaticamente no
                  banco local deste aparelho e podem ser exportadas pelo Backup JSON acima.
                </p>
              )}
              <p className="border-t border-[#e2d8cb] pt-3.5 text-xs font-medium text-[#2c2623] sm:text-sm">
                Formas de pagamento aceitas:{' '}
                <span className="font-normal text-[#6b5f57]">
                  Pix · Cartão de Crédito · Cartão de Débito
                </span>
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e2d8cb] bg-[#f2ece4]/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-[#6b5f57] lg:flex-row lg:items-center lg:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display text-sm font-semibold text-[#2c2623]">
              Marygey Calçados
            </span>
            <span aria-hidden="true">·</span>
            <span>Rasteirinhas e Papetes Femininas</span>
            <span aria-hidden="true">·</span>
            <span>Pagamento: Pix · Cartão de Crédito · Cartão de Débito</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="https://www.instagram.com/marygeycalcados/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#a66a3e] transition-colors hover:text-[#8c5630] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
            >
              @marygeycalcados
            </a>
            <a
              href="mailto:marygeycalcados@gmail.com"
              className="font-medium text-[#2c2623] transition-colors hover:text-[#a66a3e] hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66a3e]"
            >
              marygeycalcados@gmail.com
            </a>
            <span aria-hidden="true" className="hidden sm:inline text-[#cbbba8]">
              ·
            </span>
            <a href="#carrossel" className="hover:text-[#2c2623] hover:underline">
              Destaques
            </a>
            <a href="#vitrine" className="hover:text-[#2c2623] hover:underline">
              Coleção
            </a>
            {isAdmin && (
              <a href="#backup" className="hover:text-[#2c2623] hover:underline">
                Backup
              </a>
            )}
          </div>
        </div>
      </footer>

      <QuickViewModal
        item={quickViewItem}
        isAdmin={isAdmin}
        onClose={() => setQuickViewItem(null)}
        onEditInCarousel={handleEditInCarousel}
        onRemoveItem={handleRemoveItem}
      />
    </div>
  );
}
