import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Adjustments,
  BlendMode,
  CropRect,
  EditorDocument,
  Layer,
  SavedProjectMeta,
  ThemeMode,
  ToolId,
} from './types/editor';
import { createEmptyDocument, createId } from './state/presets';
import { useHistory } from './state/useHistory';
import {
  generateSamplePhotoDataURL,
  loadImage,
  readFileAsDataURL,
} from './engine/imageCache';
import {
  createImageLayer,
  createShapeLayer,
  createTextLayer,
} from './engine/layerFactory';
import {
  applyCropToDocument,
  flipDocument,
  resizeDocument,
  rotateDocument90,
} from './engine/documentOps';
import {
  deleteProjectFromDB,
  listProjectsFromDB,
  loadProjectFromDB,
  saveProjectToDB,
} from './storage/indexedDb';
import { CanvasViewport } from './components/CanvasViewport';
import { TransformOverlay } from './components/TransformOverlay';
import { CropOverlay } from './components/CropOverlay';
import { LayersPanel } from './components/LayersPanel';
import { AdjustmentsPanel } from './components/AdjustmentsPanel';
import { CropTransformPanel } from './components/CropTransformPanel';
import { LayerPropertiesPanel } from './components/LayerPropertiesPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { ExportDialog } from './components/ExportDialog';
import { ProjectsDialog } from './components/ProjectsDialog';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import {
  ChevronDown,
  ChevronUp,
  Crop,
  Download,
  FolderOpen,
  Hand,
  HelpCircle,
  History as HistoryIcon,
  ImagePlus,
  Layers as LayersIcon,
  Maximize2,
  Moon,
  MousePointer2,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Save,
  SlidersHorizontal,
  SplitSquareHorizontal,
  Square,
  Sun,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import './App.css';

type InspectorTab = 'properties' | 'layers' | 'history';

export function App() {
  const {
    present: doc,
    entries,
    index: historyIndex,
    canUndo,
    canRedo,
    push,
    undo,
    redo,
    jumpTo,
    reset,
  } = useHistory(createEmptyDocument(1280, 800, 'Untitled Design'), 'New Canvas');

  const [liveDoc, setLiveDoc] = useState<EditorDocument | null>(null);
  const activeDoc = liveDoc ?? doc;

  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeTool, setActiveTool] = useState<ToolId>('select');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('properties');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(0.75);
  const [zoomInput, setZoomInput] = useState<string | null>(null);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState(false);

  const [compareMode, setCompareMode] = useState(false);
  const [compareSplit, setCompareSplit] = useState(0.5);

  const [cropRect, setCropRect] = useState<CropRect>({
    x: 0,
    y: 0,
    width: 1280,
    height: 800,
  });
  const [aspectPresetId, setAspectPresetId] = useState('free');
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  const [showExport, setShowExport] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showEmptyPrompt, setShowEmptyPrompt] = useState(true);
  const [savedProjects, setSavedProjects] = useState<SavedProjectMeta[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const openBaseInputRef = useRef<HTMLInputElement | null>(null);
  const addLayerInputRef = useRef<HTMLInputElement | null>(null);
  const viewportDimsRef = useRef<{ w: number; h: number }>({ w: 800, h: 600 });

  useEffect(() => {
    window.document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    setLiveDoc(null);
  }, [doc]);

  useEffect(() => {
    if (!showEmptyPrompt || activeDoc.layers.length > 0) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement)?.closest('.empty-canvas-card')) {
        setShowEmptyPrompt(false);
      }
    };
    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [showEmptyPrompt, activeDoc.layers.length]);

  const refreshProjects = useCallback(async () => {
    try {
      const list = await listProjectsFromDB();
      setSavedProjects(list);
    } catch {
      // IndexedDB may be unavailable in restricted contexts
    }
  }, []);

  useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  const fitToScreen = useCallback(
    (vw?: number, vh?: number) => {
      const w = vw ?? viewportDimsRef.current.w;
      const h = vh ?? viewportDimsRef.current.h;
      viewportDimsRef.current = { w, h };
      const pad = w < 640 || h < 500 ? 16 : 32;
      const nextZoom = Math.min(
        1.5,
        Math.max(0.1, Math.min((w - pad) / activeDoc.width, (h - pad) / activeDoc.height))
      );
      setZoom(Number(nextZoom.toFixed(3)));
      setPan({ x: 0, y: 0 });
    },
    [activeDoc.width, activeDoc.height]
  );

  const commitDoc = useCallback(
    (next: EditorDocument, label: string) => {
      setLiveDoc(null);
      push(next, label);
    },
    [push]
  );

  const handleOpenImageFile = async (file: File, asOverlay = false) => {
    const src = await readFileAsDataURL(file);
    const img = await loadImage(src);
    const cleanName = file.name.replace(/\.[^.]+$/, '');

    if (!asOverlay && activeDoc.layers.length === 0) {
      const baseLayer = createImageLayer(
        src,
        img.naturalWidth,
        img.naturalHeight,
        img.naturalWidth,
        img.naturalHeight,
        cleanName,
        true
      );
      const nextDoc: EditorDocument = {
        ...createEmptyDocument(img.naturalWidth, img.naturalHeight, cleanName),
        layers: [baseLayer],
      };
      reset(nextDoc, `Open ${cleanName}`);
      setSelectedLayerId(baseLayer.id);
    } else {
      const layer = createImageLayer(
        src,
        img.naturalWidth,
        img.naturalHeight,
        activeDoc.width,
        activeDoc.height,
        cleanName,
        false
      );
      commitDoc(
        { ...activeDoc, layers: [...activeDoc.layers, layer] },
        `Add Image: ${cleanName}`
      );
      setSelectedLayerId(layer.id);
      setActiveTool('select');
    }
  };

  const handleLoadSample = async () => {
    const src = generateSamplePhotoDataURL(1280, 854);
    const img = await loadImage(src);
    const baseLayer = createImageLayer(
      src,
      img.naturalWidth,
      img.naturalHeight,
      img.naturalWidth,
      img.naturalHeight,
      'Dusk Ridge',
      true
    );
    const nextDoc: EditorDocument = {
      ...createEmptyDocument(img.naturalWidth, img.naturalHeight, 'Dusk Ridge'),
      layers: [baseLayer],
    };
    reset(nextDoc, 'Open Sample Photo');
    setSelectedLayerId(baseLayer.id);
  };

  const handleAddText = useCallback(() => {
    const layer = createTextLayer(activeDoc.width, activeDoc.height);
    commitDoc(
      { ...activeDoc, layers: [...activeDoc.layers, layer] },
      'Add Text Layer'
    );
    setSelectedLayerId(layer.id);
    setActiveTool('select');
    setInspectorTab('properties');
  }, [activeDoc, commitDoc]);

  const handleAddShape = useCallback(() => {
    const layer = createShapeLayer(activeDoc.width, activeDoc.height, 'rect');
    commitDoc(
      { ...activeDoc, layers: [...activeDoc.layers, layer] },
      'Add Shape Layer'
    );
    setSelectedLayerId(layer.id);
    setActiveTool('select');
    setInspectorTab('properties');
  }, [activeDoc, commitDoc]);

  const handleEnterCrop = useCallback(() => {
    setCropRect({ x: 0, y: 0, width: activeDoc.width, height: activeDoc.height });
    setAspectPresetId('free');
    setAspectRatio(null);
    setActiveTool('crop');
    setInspectorTab('properties');
  }, [activeDoc.width, activeDoc.height]);

  const handleSelectAspect = (presetId: string, ratio: number | null) => {
    setAspectPresetId(presetId);
    setAspectRatio(ratio);
    if (!ratio) return;
    let w = activeDoc.width;
    let h = Math.round(w / ratio);
    if (h > activeDoc.height) {
      h = activeDoc.height;
      w = Math.round(h * ratio);
    }
    setCropRect({
      x: Math.round((activeDoc.width - w) / 2),
      y: Math.round((activeDoc.height - h) / 2),
      width: w,
      height: h,
    });
  };

  const handleSaveProject = useCallback(async () => {
    setSaveStatus('saving');
    try {
      await saveProjectToDB(activeDoc);
      await refreshProjects();
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 1800);
    } catch {
      setSaveStatus('idle');
    }
  }, [activeDoc, refreshProjects]);

  const handleDeleteLayer = useCallback(
    (id: string) => {
      const target = activeDoc.layers.find((l) => l.id === id);
      if (!target || target.locked) return;
      commitDoc(
        { ...activeDoc, layers: activeDoc.layers.filter((l) => l.id !== id) },
        `Delete ${target.name}`
      );
      if (selectedLayerId === id) setSelectedLayerId(null);
    },
    [activeDoc, commitDoc, selectedLayerId]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProject();
        return;
      }
      if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setShowExport(true);
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedLayerId) {
          e.preventDefault();
          handleDeleteLayer(selectedLayerId);
        }
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'v':
          setActiveTool('select');
          break;
        case 'h':
          setActiveTool('pan');
          break;
        case 'c':
          handleEnterCrop();
          break;
        case 't':
          handleAddText();
          break;
        case 'r':
          handleAddShape();
          break;
        case 'a':
          setActiveTool('adjust');
          setInspectorTab('properties');
          break;
        case '\\':
          if (activeDoc.layers.length > 0) {
            setCompareMode((v) => !v);
          }
          break;
        case '0':
          fitToScreen();
          break;
        case '1':
          setZoom(1);
          setPan({ x: 0, y: 0 });
          break;
        case '=':
        case '+':
          setZoom((z) => Math.min(8, Number((z * 1.15).toFixed(3))));
          break;
        case '-':
          setZoom((z) => Math.max(0.1, Number((z * 0.85).toFixed(3))));
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    undo,
    redo,
    handleSaveProject,
    selectedLayerId,
    handleDeleteLayer,
    handleEnterCrop,
    handleAddText,
    handleAddShape,
    fitToScreen,
    activeDoc.layers.length,
  ]);

  const updateLayerLive = (updated: Layer) => {
    setLiveDoc({
      ...activeDoc,
      layers: activeDoc.layers.map((l) => (l.id === updated.id ? updated : l)),
    });
  };

  const updateLayerCommit = (updated: Layer, label: string) => {
    commitDoc(
      {
        ...activeDoc,
        layers: activeDoc.layers.map((l) => (l.id === updated.id ? updated : l)),
      },
      label
    );
  };

  const selectedLayer =
    activeDoc.layers.find((l) => l.id === selectedLayerId) ?? null;
  const canCompare = activeDoc.layers.length > 0;

  const zoomControls = (
    <>
      <button
        type="button"
        className="icon-btn-sm"
        title="Zoom out (-)"
        onClick={() => setZoom((z) => Math.max(0.1, Number((z * 0.85).toFixed(3))))}
      >
        <ZoomOut size={14} />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label="Zoom percentage"
        className="zoom-readout-input tabular-nums"
        value={zoomInput !== null ? zoomInput : `${Math.round(zoom * 100)}%`}
        onFocus={(e) => {
          setZoomInput(String(Math.round(zoom * 100)));
          requestAnimationFrame(() => e.target.select());
        }}
        onChange={(e) => setZoomInput(e.target.value)}
        onBlur={() => {
          if (zoomInput !== null) {
            const parsed = parseFloat(zoomInput.replace('%', '').trim());
            if (!Number.isNaN(parsed)) {
              const clamped = Math.min(800, Math.max(10, parsed));
              setZoom(Number((clamped / 100).toFixed(3)));
            }
            setZoomInput(null);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            setZoomInput(null);
            e.currentTarget.blur();
          }
        }}
      />
      <button
        type="button"
        className="icon-btn-sm"
        title="Zoom in (+)"
        onClick={() => setZoom((z) => Math.min(8, Number((z * 1.15).toFixed(3))))}
      >
        <ZoomIn size={14} />
      </button>
      <button
        type="button"
        className="btn-ghost-sm"
        title="Fit to screen (0)"
        onClick={() => fitToScreen()}
      >
        <Maximize2 size={12} />
        Fit
      </button>
    </>
  );

  return (
    <div className="studio-shell">
      {/* Hidden file inputs */}
      <input
        ref={openBaseInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleOpenImageFile(f, false);
          e.target.value = '';
        }}
      />
      <input
        ref={addLayerInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleOpenImageFile(f, true);
          e.target.value = '';
        }}
      />

      {/* Top Command Bar */}
      <header className="topbar">
        <div className="topbar-left">
          <input
            type="text"
            aria-label="Project name"
            className="project-title-input"
            value={activeDoc.name}
            onChange={(e) => setLiveDoc({ ...activeDoc, name: e.target.value })}
            onBlur={(e) => {
              if (e.target.value !== doc.name) {
                commitDoc({ ...activeDoc, name: e.target.value || 'Untitled Design' }, 'Rename Project');
              }
            }}
          />
          <span className="doc-dims tabular-nums">
            {activeDoc.width}×{activeDoc.height}
          </span>
        </div>

        <div className="topbar-center">
          <button
            type="button"
            className="icon-btn"
            title="Projects & New Canvas"
            onClick={() => {
              refreshProjects();
              setShowProjects(true);
            }}
          >
            <FolderOpen size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Save to IndexedDB (Ctrl+S)"
            onClick={handleSaveProject}
          >
            <Save size={16} />
          </button>
          {saveStatus === 'saved' && <span className="save-pill">Saved</span>}

          <div className="topbar-sep" />

          <button
            type="button"
            className="icon-btn"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Redo (Ctrl+Shift+Z)"
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 size={16} />
          </button>

          <div className="topbar-sep" />

          <button
            type="button"
            className={`btn btn-secondary btn-sm ${compareMode && canCompare ? 'is-active' : ''}`}
            title={canCompare ? 'Before / After Comparison (\\)' : 'Open an image or add a layer to compare'}
            disabled={!canCompare}
            onClick={() => {
              if (canCompare) setCompareMode((v) => !v);
            }}
          >
            <SplitSquareHorizontal size={14} />
            <span className="hide-sm">Compare</span>
          </button>
        </div>

        <div className="topbar-right">
          <div className="zoom-group">{zoomControls}</div>

          <button
            type="button"
            className="icon-btn"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            type="button"
            className="icon-btn hide-xs"
            title="Keyboard shortcuts (?)"
            onClick={() => setShowShortcuts(true)}
          >
            <HelpCircle size={16} />
          </button>

          <button
            type="button"
            className="icon-btn sidebar-toggle-desktop"
            title={desktopSidebarOpen ? 'Hide right sidebar' : 'Show right sidebar'}
            aria-label={desktopSidebarOpen ? 'Hide right sidebar' : 'Show right sidebar'}
            onClick={() => setDesktopSidebarOpen((v) => !v)}
          >
            {desktopSidebarOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            title="Export Image"
            onClick={() => setShowExport(true)}
          >
            <Download size={14} />
            <span className="hide-xs">Export</span>
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <div className="workspace-body">
        <div className="canvas-row">
        {/* Left Tool Rail */}
        <aside className="tool-rail" aria-label="Editor tools">
          <button
            type="button"
            className={`tool-btn ${activeTool === 'select' ? 'is-active' : ''}`}
            title="Select / Transform (V)"
            onClick={() => setActiveTool('select')}
          >
            <MousePointer2 size={18} />
          </button>
          <button
            type="button"
            className={`tool-btn ${activeTool === 'pan' ? 'is-active' : ''}`}
            title="Pan Canvas (H)"
            onClick={() => setActiveTool('pan')}
          >
            <Hand size={18} />
          </button>
          <button
            type="button"
            className={`tool-btn ${activeTool === 'crop' ? 'is-active' : ''}`}
            title="Crop, Rotate & Resize (C)"
            onClick={handleEnterCrop}
          >
            <Crop size={18} />
          </button>
          <div className="tool-sep" />
          <button
            type="button"
            className="tool-btn"
            title="Add Text Layer (T)"
            onClick={handleAddText}
          >
            <Type size={18} />
          </button>
          <button
            type="button"
            className="tool-btn"
            title="Add Shape Layer (R)"
            onClick={handleAddShape}
          >
            <Square size={18} />
          </button>
          <button
            type="button"
            className="tool-btn"
            title="Add Image Layer"
            onClick={() => addLayerInputRef.current?.click()}
          >
            <ImagePlus size={18} />
          </button>
          <div className="tool-sep" />
          <button
            type="button"
            className={`tool-btn ${activeTool === 'adjust' ? 'is-active' : ''}`}
            title="Adjustments & Presets (A)"
            onClick={() => {
              setActiveTool('adjust');
              setInspectorTab('properties');
            }}
          >
            <SlidersHorizontal size={18} />
          </button>
        </aside>

        {/* Center Canvas Viewport */}
        <main className="canvas-main">
          <CanvasViewport
            document={activeDoc}
            zoom={zoom}
            pan={pan}
            onZoomChange={setZoom}
            onPanChange={setPan}
            onFitRequest={fitToScreen}
            activeTool={activeTool}
            spacePressed={spacePressed}
            compareMode={compareMode && canCompare}
            compareSplit={compareSplit}
            onCompareSplitChange={setCompareSplit}
            onOpenFileDrop={(f) => handleOpenImageFile(f, activeDoc.layers.length > 0)}
            onLoadSample={handleLoadSample}
            onTriggerOpenFile={() => openBaseInputRef.current?.click()}
            showEmptyPrompt={showEmptyPrompt}
            cropRect={activeTool === 'crop' ? cropRect : null}
          >
            {activeTool === 'crop' ? (
              <CropOverlay
                docWidth={activeDoc.width}
                docHeight={activeDoc.height}
                cropRect={cropRect}
                aspectRatio={aspectRatio}
                zoom={zoom}
                onChange={setCropRect}
              />
            ) : (
              <TransformOverlay
                layers={activeDoc.layers}
                selectedLayerId={selectedLayerId}
                zoom={zoom}
                activeTool={activeTool}
                spacePressed={spacePressed}
                onSelectLayer={setSelectedLayerId}
                onLiveLayerChange={updateLayerLive}
                onCommitLayerChange={updateLayerCommit}
              />
            )}
          </CanvasViewport>
          <div className="mobile-zoom-bar">{zoomControls}</div>
        </main>
        </div>

        {/* Right / Bottom Inspector Panel */}
        <aside
          className={`inspector ${mobileSheetOpen ? 'is-sheet-open' : ''} ${!desktopSidebarOpen ? 'is-collapsed-desktop' : ''}`}
          aria-label="Inspector"
        >
          <div className="inspector-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'properties'}
              className={`inspector-tab ${inspectorTab === 'properties' ? 'is-active' : ''}`}
              onClick={() => {
                if (mobileSheetOpen && inspectorTab === 'properties') {
                  setMobileSheetOpen(false);
                } else {
                  setInspectorTab('properties');
                  setMobileSheetOpen(true);
                }
              }}
            >
              <SlidersHorizontal size={13} />
              <span>Adjust</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'layers'}
              className={`inspector-tab ${inspectorTab === 'layers' ? 'is-active' : ''}`}
              onClick={() => {
                if (mobileSheetOpen && inspectorTab === 'layers') {
                  setMobileSheetOpen(false);
                } else {
                  setInspectorTab('layers');
                  setMobileSheetOpen(true);
                }
              }}
            >
              <LayersIcon size={13} />
              <span>Layers ({activeDoc.layers.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'history'}
              className={`inspector-tab ${inspectorTab === 'history' ? 'is-active' : ''}`}
              onClick={() => {
                if (mobileSheetOpen && inspectorTab === 'history') {
                  setMobileSheetOpen(false);
                } else {
                  setInspectorTab('history');
                  setMobileSheetOpen(true);
                }
              }}
            >
              <HistoryIcon size={13} />
              <span>History</span>
            </button>
            <button
              type="button"
              className="icon-btn-sm mobile-sheet-toggle"
              aria-label={mobileSheetOpen ? 'Collapse panel' : 'Expand panel'}
              title={mobileSheetOpen ? 'Collapse' : 'Expand'}
              onClick={() => setMobileSheetOpen((v) => !v)}
            >
              {mobileSheetOpen ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
            </button>
          </div>

          <div className="inspector-body">
            {inspectorTab === 'properties' && activeTool === 'crop' && (
              <CropTransformPanel
                docWidth={activeDoc.width}
                docHeight={activeDoc.height}
                cropRect={cropRect}
                aspectPresetId={aspectPresetId}
                onSelectAspect={handleSelectAspect}
                onApplyCrop={() => {
                  commitDoc(applyCropToDocument(activeDoc, cropRect), 'Crop Canvas');
                  setActiveTool('select');
                }}
                onCancelCrop={() => setActiveTool('select')}
                onRotate={(dir) =>
                  commitDoc(
                    rotateDocument90(activeDoc, dir),
                    `Rotate 90° ${dir.toUpperCase()}`
                  )
                }
                onFlip={(axis) =>
                  commitDoc(
                    flipDocument(activeDoc, axis),
                    `Flip ${axis === 'x' ? 'Horizontal' : 'Vertical'}`
                  )
                }
                onResize={(w, h) =>
                  commitDoc(resizeDocument(activeDoc, w, h), `Resize ${w}×${h}`)
                }
              />
            )}

            {inspectorTab === 'properties' &&
              activeTool !== 'crop' &&
              selectedLayer &&
              activeTool !== 'adjust' && (
                <>
                  <LayerPropertiesPanel
                    layer={selectedLayer}
                    onLiveChange={updateLayerLive}
                    onCommitChange={updateLayerCommit}
                  />
                  <hr className="panel-divider" />
                  <AdjustmentsPanel
                    adjustments={activeDoc.adjustments}
                    onLiveChange={(adj: Adjustments) =>
                      setLiveDoc({ ...activeDoc, adjustments: adj })
                    }
                    onCommitChange={(adj: Adjustments, label: string) =>
                      commitDoc({ ...activeDoc, adjustments: adj }, label)
                    }
                  />
                </>
              )}

            {inspectorTab === 'properties' &&
              activeTool !== 'crop' &&
              (!selectedLayer || activeTool === 'adjust') && (
                <AdjustmentsPanel
                  adjustments={activeDoc.adjustments}
                  onLiveChange={(adj: Adjustments) =>
                    setLiveDoc({ ...activeDoc, adjustments: adj })
                  }
                  onCommitChange={(adj: Adjustments, label: string) =>
                    commitDoc({ ...activeDoc, adjustments: adj }, label)
                  }
                />
              )}

            {inspectorTab === 'layers' && (
              <LayersPanel
                layers={activeDoc.layers}
                selectedLayerId={selectedLayerId}
                onSelectLayer={setSelectedLayerId}
                onToggleVisible={(id) => {
                  const l = activeDoc.layers.find((x) => x.id === id);
                  if (l)
                    updateLayerCommit(
                      { ...l, visible: !l.visible },
                      `${l.visible ? 'Hide' : 'Show'} ${l.name}`
                    );
                }}
                onToggleLock={(id) => {
                  const l = activeDoc.layers.find((x) => x.id === id);
                  if (l)
                    updateLayerCommit(
                      { ...l, locked: !l.locked },
                      `${l.locked ? 'Unlock' : 'Lock'} ${l.name}`
                    );
                }}
                onReorder={(from, to) => {
                  const next = [...activeDoc.layers];
                  const [moved] = next.splice(from, 1);
                  next.splice(to, 0, moved);
                  commitDoc({ ...activeDoc, layers: next }, `Reorder ${moved.name}`);
                }}
                onOpacityLive={(id, opacity) => {
                  const l = activeDoc.layers.find((x) => x.id === id);
                  if (l) updateLayerLive({ ...l, opacity });
                }}
                onOpacityCommit={(id, opacity) => {
                  const l = activeDoc.layers.find((x) => x.id === id);
                  if (l)
                    updateLayerCommit(
                      { ...l, opacity },
                      `Opacity ${Math.round(opacity * 100)}%`
                    );
                }}
                onBlendModeChange={(id, blendMode: BlendMode) => {
                  const l = activeDoc.layers.find((x) => x.id === id);
                  if (l) updateLayerCommit({ ...l, blendMode }, `Blend: ${blendMode}`);
                }}
                onDuplicate={(id) => {
                  const l = activeDoc.layers.find((x) => x.id === id);
                  if (!l) return;
                  const copy: Layer = {
                    ...structuredClone(l),
                    id: createId(l.type),
                    name: `${l.name} Copy`,
                    x: l.x + 24,
                    y: l.y + 24,
                    isBase: false,
                  } as Layer;
                  commitDoc(
                    { ...activeDoc, layers: [...activeDoc.layers, copy] },
                    `Duplicate ${l.name}`
                  );
                  setSelectedLayerId(copy.id);
                }}
                onDelete={handleDeleteLayer}
              />
            )}

            {inspectorTab === 'history' && (
              <HistoryPanel
                entries={entries}
                currentIndex={historyIndex}
                onJumpTo={jumpTo}
              />
            )}
          </div>
        </aside>
      </div>

      {/* Dialogs */}
      <ExportDialog
        open={showExport}
        document={activeDoc}
        onClose={() => setShowExport(false)}
      />
      <ProjectsDialog
        open={showProjects}
        projects={savedProjects}
        currentProjectId={activeDoc.id}
        onClose={() => setShowProjects(false)}
        onOpenProject={async (id) => {
          const loaded = await loadProjectFromDB(id);
          if (loaded) {
            reset(loaded, `Open ${loaded.name}`);
            setSelectedLayerId(loaded.layers[0]?.id ?? null);
          }
        }}
        onDeleteProject={async (id) => {
          await deleteProjectFromDB(id);
          await refreshProjects();
        }}
        onNewProject={(w, h, name) => {
          reset(createEmptyDocument(w, h, name), 'New Canvas');
          setSelectedLayerId(null);
          setShowEmptyPrompt(true);
        }}
      />
      <ShortcutsDialog
        open={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />
    </div>
  );
}

export default App;
