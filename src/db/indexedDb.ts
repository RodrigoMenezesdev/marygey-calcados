import { SandalItem } from '../types/sandal';

/* ==========================================================================
   BANCO DE DADOS LOCAL COM INDEXEDDB — MARY CALÇADOS
   --------------------------------------------------------------------------
   O IndexedDB armazena os objetos completos dos modelos — incluindo o Blob
   binário das fotos enviadas — diretamente no navegador do usuário.
   Diferente do localStorage (limitado a ~5MB e apenas texto), o IndexedDB
   permite guardar muitas fotos locais com segurança e rapidez, mantendo tudo
   salvo mesmo após atualizar a página (F5) ou fechar o navegador.
   ========================================================================== */

const DB_NAME = 'mary_calcados_db';
const DB_VERSION = 1;
const STORE_MODELS = 'modelos';
const STORE_META = 'config';
const META_INITIALIZED_KEY = 'inicializado';

/** Registro salvo internamente no IndexedDB (sem URLs temporárias de sessão) */
interface StoredSandalRecord {
  id: string;
  name: string;
  category: SandalItem['category'];
  price: string;
  colors: string;
  sizes: string;
  notes: string;
  paymentUrl?: string;
  /** Caminho de fallback/exemplo ou Data URL quando não houver Blob */
  imageSrc: string;
  /** Imagem local armazenada como Blob binário permanente */
  imageBlob?: Blob;
  fileName?: string;
  sortOrder: number;
  isExample?: boolean;
  updatedAt: string;
}

/** Abre (ou cria na primeira execução) o banco de dados IndexedDB */
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não está disponível neste navegador.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    // Executado na criação inicial ou atualização de versão do banco
    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_MODELS)) {
        const store = db.createObjectStore(STORE_MODELS, { keyPath: 'id' });
        store.createIndex('sortOrder', 'sortOrder', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Erro ao abrir o banco de dados IndexedDB.'));
  });
}

/** Converte um registro salvo no IndexedDB para o formato usado pela interface */
function recordToSandalItem(record: StoredSandalRecord): SandalItem {
  // Se houver Blob salvo no IndexedDB, cria uma URL local imediata para o <img>
  const displayUrl = record.imageBlob
    ? URL.createObjectURL(record.imageBlob)
    : record.imageSrc;

  return {
    id: record.id,
    name: record.name,
    category: record.category,
    price: record.price,
    colors: record.colors ?? '',
    sizes: record.sizes ?? '',
    notes: record.notes ?? '',
    paymentUrl: record.paymentUrl ?? '',
    imageUrl: displayUrl,
    imageBlob: record.imageBlob,
    fileName: record.fileName,
    sortOrder: typeof record.sortOrder === 'number' ? record.sortOrder : 0,
    isExample: record.isExample,
    updatedAt: record.updatedAt,
  };
}

/** Converte o item da interface para o formato persistido no IndexedDB */
function sandalItemToRecord(item: SandalItem, index: number): StoredSandalRecord {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    price: item.price,
    colors: item.colors,
    sizes: item.sizes,
    notes: item.notes,
    paymentUrl: item.paymentUrl?.trim() || '',
    // Evita gravar blob:// temporário; o arquivo real vai no campo imageBlob
    imageSrc: item.imageUrl.startsWith('blob:') ? '' : item.imageUrl,
    imageBlob: item.imageBlob,
    fileName: item.fileName,
    sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : index,
    isExample: item.isExample,
    updatedAt: item.updatedAt,
  };
}

/** Verifica se o catálogo já foi inicializado anteriormente neste dispositivo */
export async function isCatalogInitializedInDb(): Promise<boolean> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const store = tx.objectStore(STORE_META);
    const req = store.get(META_INITIALIZED_KEY);

    req.onsuccess = () => {
      resolve(Boolean(req.result && (req.result as { value?: boolean }).value));
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

/** Marca no IndexedDB que o primeiro acesso já foi concluído */
export async function markCatalogInitializedInDb(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key: META_INITIALIZED_KEY, value: true });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Carrega todos os modelos salvos no IndexedDB ordenados por sortOrder */
export async function getAllSandalsFromDb(): Promise<SandalItem[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MODELS, 'readonly');
    const store = tx.objectStore(STORE_MODELS);
    const req = store.getAll();

    req.onsuccess = () => {
      const records = (req.result as StoredSandalRecord[]) ?? [];
      records.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      resolve(records.map(recordToSandalItem));
    };

    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

/** Insere ou atualiza um único modelo (incluindo sua foto em Blob) no IndexedDB */
export async function saveSandalToDb(item: SandalItem, index = 0): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_MODELS, STORE_META], 'readwrite');
    tx.objectStore(STORE_MODELS).put(sandalItemToRecord(item, index));
    tx.objectStore(STORE_META).put({ key: META_INITIALIZED_KEY, value: true });

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Substitui toda a coleção salva no IndexedDB (usado em importação/restauração) */
export async function replaceAllSandalsInDb(items: SandalItem[]): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_MODELS, STORE_META], 'readwrite');
    const store = tx.objectStore(STORE_MODELS);
    store.clear();

    items.forEach((item, index) => {
      store.put(sandalItemToRecord(item, index));
    });

    tx.objectStore(STORE_META).put({ key: META_INITIALIZED_KEY, value: true });

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Remove um modelo específico do IndexedDB pelo seu ID */
export async function deleteSandalFromDb(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MODELS, 'readwrite');
    tx.objectStore(STORE_MODELS).delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Limpa todos os modelos salvos no IndexedDB mantendo o histórico de inicialização */
export async function clearSandalsInDb(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_MODELS, STORE_META], 'readwrite');
    tx.objectStore(STORE_MODELS).clear();
    tx.objectStore(STORE_META).put({ key: META_INITIALIZED_KEY, value: true });

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
