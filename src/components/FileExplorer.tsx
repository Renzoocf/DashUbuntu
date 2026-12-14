import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileArchive,
  FileCode2,
  FileImage,
  FileText,
  Film,
  Folder,
  FolderPlus,
  Hash,
  Search,
  Upload,
} from 'lucide-react';
import type { FileCategory, HomelabFile, HomelabFolder } from '../data/mockData';

interface FileExplorerProps {
  folders: HomelabFolder[];
  files: HomelabFile[];
  backendConnected?: boolean;
  onPreviewFile: (file: HomelabFile) => void;
  onDownloadFile: (file: HomelabFile) => void;
  onSimulateUpload: (folderName: string) => void;
  onSimulateNewFolder: (parentName: string) => void;
}

function getFileIcon(category: FileCategory) {
  switch (category) {
    case 'video':
      return <Film className="h-4 w-4 text-emerald-400 shrink-0" />;
    case 'document':
      return <FileText className="h-4 w-4 text-amber-400 shrink-0" />;
    case 'image':
      return <FileImage className="h-4 w-4 text-sky-400 shrink-0" />;
    case 'code':
      return <FileCode2 className="h-4 w-4 text-cyan-400 shrink-0" />;
    case 'archive':
      return <FileArchive className="h-4 w-4 text-violet-400 shrink-0" />;
  }
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  folders,
  files,
  backendConnected = false,
  onPreviewFile,
  onDownloadFile,
  onSimulateUpload,
  onSimulateNewFolder,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string>('root');
  const [treeMode, setTreeMode] = useState<'folders' | 'tags'>('folders');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    root: true,
    'videos-fiara-dir': true,
  });

  // Real Ubuntu filesystem state when backendConnected === true
  const [realDir, setRealDir] = useState<string>('');
  const [realParentDir, setRealParentDir] = useState<string | null>(null);
  const [realFolders, setRealFolders] = useState<HomelabFolder[]>([]);
  const [realFiles, setRealFiles] = useState<HomelabFile[]>([]);

  useEffect(() => {
    if (!backendConnected) return;
    const query = realDir ? `?dir=${encodeURIComponent(realDir)}` : '';
    fetch(`/api/files${query}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setRealParentDir(data.parentDir || null);
        setRealFolders(
          (data.folders || []).map((f: { id: string; name: string; path: string }) => ({
            id: f.id,
            name: f.name,
            parentId: data.currentDir,
            path: f.path,
            badges: ['DIR'],
            accent: 'text-emerald-300',
          }))
        );
        setRealFiles(data.files || []);
      })
      .catch(() => {});
  }, [backendConnected, realDir]);

  // Count files inside a folder (including descendants)
  const getFolderFileCount = useMemo(() => {
    const countRecursive = (folderId: string): number => {
      const direct = files.filter((f) => f.folderId === folderId).length;
      const children = folders.filter((fld) => fld.parentId === folderId);
      return (
        direct + children.reduce((acc, child) => acc + countRecursive(child.id), 0)
      );
    };
    return countRecursive;
  }, [files, folders]);

  // All unique tags with counts
  const tagStats = useMemo(() => {
    const map = new Map<string, number>();
    files.forEach((f) => {
      f.tags.forEach((t) => map.set(t, (map.get(t) || 0) + 1));
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [files]);

  const currentFolder =
    folders.find((f) => f.id === selectedFolderId) || folders[0];

  // Breadcrumb trail
  const breadcrumbs = useMemo(() => {
    const trail: HomelabFolder[] = [];
    let cursor: HomelabFolder | undefined = currentFolder;
    while (cursor) {
      trail.unshift(cursor);
      cursor = cursor.parentId
        ? folders.find((f) => f.id === cursor?.parentId)
        : undefined;
    }
    return trail;
  }, [currentFolder, folders]);

  // Subfolders of current folder
  const childFolders = useMemo(() => {
    if (backendConnected) {
      const q = searchQuery.trim().toLowerCase();
      return q
        ? realFolders.filter((f) => f.name.toLowerCase().includes(q))
        : realFolders;
    }
    if (selectedTag || searchQuery.trim()) return [];
    return folders.filter((f) => f.parentId === selectedFolderId);
  }, [backendConnected, realFolders, folders, selectedFolderId, selectedTag, searchQuery]);

  // Visible files
  const visibleFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (backendConnected) {
      return q
        ? realFiles.filter((f) => f.name.toLowerCase().includes(q))
        : realFiles;
    }
    if (q) {
      return files.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.extension.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (treeMode === 'tags' && selectedTag) {
      return files.filter((f) => f.tags.includes(selectedTag));
    }
    if (selectedFolderId === 'root') {
      // In root, show recent/all files or direct files; showing recent files across drive feels great
      return files;
    }
    return files.filter((f) => f.folderId === selectedFolderId);
  }, [backendConnected, realFiles, files, searchQuery, treeMode, selectedTag, selectedFolderId]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderTree = (parentId: string | null, depth = 0) => {
    const nodes = folders.filter((f) => f.parentId === parentId);
    if (nodes.length === 0) return null;

    return (
      <div className={depth > 0 ? 'ml-3 border-l border-white/[0.08] pl-2 space-y-0.5' : 'space-y-0.5'}>
        {nodes.map((node) => {
          const hasChildren = folders.some((f) => f.parentId === node.id);
          const isExpanded = !!expandedIds[node.id];
          const isSelected =
            treeMode === 'folders' &&
            selectedFolderId === node.id &&
            !selectedTag;
          const count = getFolderFileCount(node.id);

          return (
            <div key={node.id}>
              <div
                className={`group flex items-center justify-between rounded-lg px-2 py-1.5 text-xs cursor-pointer transition ${
                  isSelected
                    ? 'bg-zinc-800/90 text-zinc-100 font-medium'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
                onClick={() => {
                  setTreeMode('folders');
                  setSelectedTag(null);
                  setSelectedFolderId(node.id);
                  if (hasChildren && !isExpanded) {
                    toggleExpand(node.id);
                  }
                }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(node.id);
                      }}
                      className="p-0.5 text-zinc-500 hover:text-zinc-200"
                      aria-label="Expandir carpeta"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      )}
                    </button>
                  ) : (
                    <span className="w-4 shrink-0" />
                  )}
                  <Folder
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  />
                  <span className="truncate">{node.name}</span>
                </div>

                <span className="ml-2 rounded bg-zinc-900/90 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 tabular-nums">
                  {count}
                </span>
              </div>

              {hasChildren && isExpanded && renderTree(node.id, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section
      aria-labelledby="files-heading"
      className="rounded-2xl border border-white/[0.08] bg-[#111114] overflow-hidden"
    >
      <div className="flex flex-col lg:flex-row min-h-[580px]">
        {/* Left Tree / Knowledge Base Panel (inspired by reference screenshot) */}
        <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0c0c0f] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="files-heading"
              className="text-xs font-semibold tracking-tight text-zinc-200"
            >
              Archivos del Servidor
            </h2>
            <button
              type="button"
              onClick={() => onSimulateNewFolder(currentFolder.name)}
              title="Nueva carpeta"
              className="rounded-lg border border-white/[0.08] bg-zinc-900 p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 active:scale-95 transition"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar archivos..."
              className="w-full rounded-xl border border-white/[0.08] bg-zinc-950 py-2 pl-8 pr-3 text-base sm:text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-emerald-500/40 focus:outline-none transition"
            />
          </div>

          {/* Folders | Tags segmented control */}
          <div className="grid grid-cols-2 rounded-xl border border-white/[0.06] bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => {
                setTreeMode('folders');
                setSelectedTag(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-medium transition ${
                treeMode === 'folders'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Carpetas
            </button>
            <button
              type="button"
              onClick={() => setTreeMode('tags')}
              className={`rounded-lg py-1.5 text-xs font-medium transition ${
                treeMode === 'tags'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Etiquetas
            </button>
          </div>

          {/* Tree or Tags list */}
          <div className="max-h-56 lg:max-h-[400px] overflow-y-auto terminal-scroll pr-1">
            {treeMode === 'folders' ? (
              renderTree(null)
            ) : (
              <div className="space-y-1">
                {tagStats.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setSelectedTag((prev) => (prev === tag ? null : tag))
                    }
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                      selectedTag === tag
                        ? 'bg-zinc-800 text-emerald-400 font-medium'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-mono">
                      <Hash className="h-3 w-3 text-zinc-500" />
                      {tag}
                    </span>
                    <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right Main Explorer Area */}
        <div className="flex-1 min-w-0 p-4 sm:p-5 space-y-6">
          {/* Top Breadcrumb + Upload Action */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.06] pb-3.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
              {selectedTag ? (
                <span className="font-mono text-emerald-400">
                  Etiqueta: #{selectedTag}
                </span>
              ) : searchQuery.trim() ? (
                <span className="text-zinc-300">
                  Resultados para{' '}
                  <strong className="text-emerald-400">"{searchQuery}"</strong>
                </span>
              ) : (
                breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.id}>
                    {idx > 0 && <span className="text-zinc-600">/</span>}
                    <button
                      type="button"
                      onClick={() => setSelectedFolderId(crumb.id)}
                      className={`rounded-md px-1.5 py-0.5 transition ${
                        idx === breadcrumbs.length - 1
                          ? 'font-semibold text-zinc-100'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))
              )}
              <span className="ml-2 hidden sm:inline font-mono text-[11px] text-zinc-500">
                {currentFolder.path}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSimulateUpload(currentFolder.name)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 active:scale-95 transition"
            >
              <Upload className="h-3.5 w-3.5 text-emerald-300/80" />
              Subir archivo
            </button>
          </div>

          {/* Folders Grid (Reference-style 3D dark folder cards) */}
          {childFolders.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Carpetas
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {childFolders.map((folder) => {
                  const count = getFolderFileCount(folder.id);
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => {
                        if (backendConnected) {
                          setRealDir(folder.path);
                        } else {
                          setSelectedFolderId(folder.id);
                          setExpandedIds((prev) => ({
                            ...prev,
                            [folder.id]: true,
                          }));
                        }
                      }}
                      className="group text-left rounded-2xl border border-white/[0.07] bg-zinc-950/70 p-3.5 hover:border-white/20 hover:bg-zinc-900/70 active:scale-[0.98] transition"
                    >
                      {/* Custom Dark Folder Graphic with peeking sheets */}
                      <div className="relative mx-auto mb-3 h-24 w-full max-w-[140px]">
                        {/* Back folder tab */}
                        <div className="absolute top-1 left-0 h-5 w-14 rounded-t-lg bg-zinc-800 border-t border-x border-white/10" />
                        {/* Peeking document sheets */}
                        <div className="absolute top-2.5 left-3 right-3 h-12 rounded-md bg-zinc-200/90 shadow-sm transform -rotate-2 group-hover:-translate-y-1 transition-transform" />
                        <div className="absolute top-3 left-5 right-2 h-12 rounded-md bg-white/95 shadow-sm transform rotate-2 group-hover:-translate-y-1.5 transition-transform" />
                        {/* Front dark folder body */}
                        <div className="absolute bottom-0 inset-x-0 h-[68px] rounded-xl border border-white/10 bg-gradient-to-b from-zinc-800/95 to-zinc-900/95 shadow-lg flex items-end p-2.5">
                          <div className="flex items-center gap-1">
                            {folder.badges.map((b) => (
                              <span
                                key={b}
                                className="rounded-md border border-white/10 bg-black/50 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-zinc-300"
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="text-center">
                        <p className="truncate text-xs sm:text-sm font-medium text-zinc-100">
                          {folder.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500 tabular-nums">
                          {count} {count === 1 ? 'archivo' : 'archivos'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Files List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Archivos ({visibleFiles.length})
              </h3>
              {(backendConnected ? realParentDir : selectedFolderId !== 'root' && !searchQuery && !selectedTag) && (
                <button
                  type="button"
                  onClick={() => {
                    if (backendConnected && realParentDir) {
                      setRealDir(realParentDir);
                    } else {
                      setSelectedFolderId(currentFolder.parentId || 'root');
                    }
                  }}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Subir un nivel
                </button>
              )}
            </div>

            {visibleFiles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-zinc-500">
                No se encontraron archivos en esta vista.
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-zinc-950/60">
                {/* Table Header (desktop) */}
                <div className="hidden sm:grid sm:grid-cols-12 gap-3 border-b border-white/[0.06] px-4 py-2.5 text-[11px] font-medium text-zinc-500">
                  <div className="col-span-5">Nombre</div>
                  <div className="col-span-2">Tamaño</div>
                  <div className="col-span-3">Origen / Fecha</div>
                  <div className="col-span-2 text-right">Acción</div>
                </div>

                <div className="divide-y divide-white/[0.05]">
                  {visibleFiles.map((file) => (
                    <div
                      key={file.id}
                      onClick={() => onPreviewFile(file)}
                      className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-3 px-4 py-3 text-xs hover:bg-white/[0.03] cursor-pointer transition"
                    >
                      <div className="sm:col-span-5 flex items-center gap-2.5 min-w-0">
                        {getFileIcon(file.category)}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-100">
                            {file.name}
                          </p>
                          <p className="sm:hidden text-[11px] text-zinc-500 font-mono">
                            {file.sizeLabel} · {file.modifiedAt}
                          </p>
                        </div>
                      </div>

                      <div className="hidden sm:block sm:col-span-2 font-mono text-zinc-400 tabular-nums">
                        {file.sizeLabel}
                      </div>

                      <div className="hidden sm:block sm:col-span-3 text-zinc-400 truncate">
                        <span className="text-zinc-300">{file.addedBy}</span>
                        <span className="mx-1.5 text-zinc-600">·</span>
                        <span className="text-[11px] text-zinc-500">
                          {file.modifiedAt}
                        </span>
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDownloadFile(file);
                          }}
                          title="Descargar archivo"
                          className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white active:scale-95 transition"
                        >
                          <Download className="h-3 w-3 text-emerald-400" />
                          <span className="sm:hidden">Descargar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
