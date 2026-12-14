<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- View Selector & Title Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
      <div class="space-y-4">
        <div class="flex items-center gap-4">
          <ViewSelector :selected-view="selectedView" @change="$emit('view-change', $event)" />
          <div class="w-px h-8 bg-slate-200 dark:bg-slate-800"></div>
          <h1 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight" style="margin-bottom:0">软件成分分析 (SBOM)</h1>
        </div>
        <p class="text-sm text-slate-500 dark:text-slate-400 font-medium max-w-2xl">
          基于 SPDX 标准生成的软件物料清单，透明化展现第三方依赖关系与潜在安全水位。
        </p>
      </div>
      <div class="flex items-center gap-3">
        <div class="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button 
            @click="viewMode = 'table'"
            :class="[
              'px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center gap-2 uppercase tracking-widest',
              viewMode === 'table' ? 'ds-nav-selected shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            ]"
          >
            <span class="material-icons-round text-sm">table_rows</span>
            列表视图
          </button>
          <button 
            @click="viewMode = 'tree'"
            :class="[
              'px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center gap-2 uppercase tracking-widest',
              viewMode === 'tree' ? 'ds-nav-selected shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            ]"
          >
            <span class="material-icons-round text-sm">account_tree</span>
            依赖树
          </button>
        </div>
        <button class="ds-btn-primary flex items-center justify-center px-5 py-3 text-[10px] font-black rounded-xl hover:shadow-xl transition-all active:scale-95 shadow-md uppercase tracking-[0.2em]">
          <span class="material-icons-round text-lg mr-2">download</span>
          导出 SPDX
        </button>
      </div>
    </div>

    <!-- Alert Banners -->
    <div class="space-y-3">
      <AlertBanner
        v-model="showAssetAlert"
        type="warning"
        title="资产预警"
        icon="info"
      >
        当前扫描结果中包含 <span class="text-rose-500 font-black underline underline-offset-4">GPL-3.0</span> 等强传染性开源协议，可能对企业核心商业逻辑产生合规影响。
      </AlertBanner>
    </div>

    <!-- Main Content Area -->
    <div v-if="viewMode === 'table'" class="space-y-6">
      <!-- Search & Filter Bar -->
      <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 shadow-sm flex flex-col md:flex-row gap-3 items-center">
        <div class="relative flex-1 group w-full">
          <span class="material-icons-round absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">search</span>
          <input 
            v-model="searchQuery"
            type="text" 
            class="w-full pl-12 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-none rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/20 transition-all placeholder-slate-400"
            placeholder="搜索组件名称、供应商、许可证或版本号..."
          />
        </div>
        <!-- 漏洞状态筛选：SBOM 默认列全部组件，可按「有无漏洞」收敛 -->
        <div class="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
          <button
            v-for="f in vulnFilters"
            :key="f.id"
            class="px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap"
            :class="vulnFilter === f.id ? 'ds-nav-selected shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'"
            @click="vulnFilter = f.id"
          >
            {{ f.label }}
            <span class="ml-1 normal-case opacity-70">{{ f.count }}</span>
          </button>
        </div>
      </div>

      <!-- 物料统计（按当前扫描结果统计，全部来自组件清单本身） -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div
          v-for="s in sbomStats"
          :key="s.label"
          class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm p-5"
        >
          <div class="flex items-center justify-between mb-3">
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{{ s.label }}</span>
            <span class="material-icons-round text-base" :class="s.iconColor">{{ s.icon }}</span>
          </div>
          <div class="flex items-baseline gap-1.5">
            <span class="text-3xl font-black ds-num" :class="s.valueColor || 'text-slate-900 dark:text-white'">{{ s.value }}</span>
            <span v-if="s.unit" class="text-[10px] font-bold text-slate-400">{{ s.unit }}</span>
          </div>
          <p class="text-[10px] font-bold text-slate-400 mt-2 truncate" :title="s.description">{{ s.description }}</p>
        </div>
      </div>

      <!-- 漏洞级别分布 + 许可证分布 -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- 漏洞级别分布 -->
        <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 class="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">漏洞级别分布</h3>
              <p class="text-xs text-slate-400 mt-1">全部组件命中的漏洞按级别汇总</p>
            </div>
            <span class="text-[10px] font-black text-slate-300 uppercase tracking-widest">Total: {{ vulnTotal }}</span>
          </div>

          <div class="flex h-3 rounded-full overflow-hidden mb-5 bg-slate-100 dark:bg-slate-800">
            <div
              v-for="s in vulnSeverityDistribution"
              :key="s.key"
              :class="s.barColor"
              :style="{ width: s.percent + '%' }"
              :title="s.label + '：' + s.count + ' 个 · ' + s.percent + '%'"
            ></div>
          </div>

          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div v-for="s in vulnSeverityDistribution" :key="s.key" class="p-3 rounded-xl border border-slate-100 dark:border-slate-800">
              <div class="flex items-center gap-2 mb-1.5">
                <span class="w-2 h-2 rounded-full" :class="s.barColor"></span>
                <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">{{ s.label }}</span>
              </div>
              <div class="flex items-baseline gap-1.5">
                <span class="text-xl font-black ds-num" :class="s.textColor">{{ s.count }}</span>
                <span class="text-[10px] font-bold text-slate-400 ds-num">{{ s.percent }}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 许可证分布 -->
        <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 class="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">许可证分布</h3>
              <p class="text-xs text-slate-400 mt-1">按组件声明的许可证归类</p>
            </div>
            <span class="text-[10px] font-black text-slate-300 uppercase tracking-widest">{{ licenseDistribution.length }} 类</span>
          </div>

          <div class="flex h-3 rounded-full overflow-hidden mb-5 bg-slate-100 dark:bg-slate-800">
            <div
              v-for="l in licenseDistribution"
              :key="l.name"
              :class="l.barColor"
              :style="{ width: l.percent + '%' }"
              :title="l.name + '：' + l.count + ' 个组件 · ' + l.percent + '%'"
            ></div>
          </div>

          <div class="space-y-3">
            <div v-for="l in licenseDistribution" :key="l.name" class="flex items-center gap-3">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="l.barColor"></span>
              <span class="text-xs font-bold text-slate-900 dark:text-white font-mono flex-1 truncate">{{ l.name }}</span>
              <span class="text-xs font-black text-slate-400 ds-num">{{ l.count }}</span>
              <span class="text-[10px] font-bold text-slate-400 ds-num w-10 text-right">{{ l.percent }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Component Table -->
      <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50/50 dark:bg-slate-900/50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100 dark:border-slate-800">
              <th class="px-4 py-5 w-12">#</th>
              <th class="px-6 py-5">组件</th>
              <th class="px-6 py-5">供应商</th>
              <th class="px-6 py-5">生态</th>
              <th class="px-6 py-5">语言</th>
              <th class="px-6 py-5">当前版本</th>
              <th class="px-6 py-5">推荐版本</th>
              <th class="px-6 py-5">漏洞分布</th>
              <th class="px-6 py-5">关联项目</th>
              <th class="px-6 py-5 text-right">许可证</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="(comp, i) in filteredComponents" :key="comp.name" class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group">
              <td class="px-4 py-6">
                <span class="text-sm font-bold text-slate-400 ds-num">{{ i + 1 }}</span>
              </td>
              <td class="px-6 py-6">
                <div class="flex flex-col">
                  <span class="text-sm font-black text-slate-900 dark:text-white font-mono tracking-tight group-hover:text-primary transition-colors">{{ comp.name }}</span>
                  <span class="text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1">{{ comp.groupId }}</span>
                </div>
              </td>
              <td class="px-6 py-6">
                <span class="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono">{{ comp.vendor }}</span>
              </td>
              <td class="px-6 py-6">
                <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 uppercase tracking-widest">
                  {{ comp.ecosystem }}
                </span>
              </td>
              <td class="px-6 py-6">
                <span class="text-xs font-bold text-slate-600 dark:text-slate-300">{{ comp.language }}</span>
              </td>
              <td class="px-6 py-6">
                <span class="text-sm font-bold text-slate-600 dark:text-slate-300 font-mono">{{ comp.version }}</span>
              </td>
              <td class="px-6 py-6">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-black font-mono" :class="comp.version === comp.recommendedVersion ? 'text-slate-400' : 'text-primary'">{{ comp.recommendedVersion }}</span>
                  <span v-if="comp.version !== comp.recommendedVersion" class="material-icons-round text-sm text-amber-500" title="存在推荐版本">arrow_upward</span>
                </div>
              </td>
              <td class="px-6 py-6">
                <div class="flex items-center gap-1">
                  <span
                    v-for="c in vulnCells(comp)"
                    :key="c.key"
                    class="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black"
                    :class="c.cls"
                    :title="c.label + '：' + c.value"
                  >{{ c.value }}</span>
                </div>
              </td>
              <td class="px-6 py-6">
                <button
                  class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-primary/30 hover:bg-white dark:hover:bg-slate-800 transition-all group/proj"
                  :title="'查看引用该组件的项目清单'"
                  @click.stop="openProjectsModal(comp)"
                >
                  <span class="text-sm font-black text-slate-700 dark:text-slate-300 ds-num">{{ (comp.projects || []).length }}</span>
                  <span class="text-[10px] font-bold text-slate-400">个项目</span>
                  <span class="material-icons-round text-xs text-slate-400 group-hover/proj:text-primary transition-colors">launch</span>
                </button>
              </td>
              <td class="px-6 py-6 text-right">
                <div class="flex items-center justify-end gap-3">
                  <span :class="['inline-flex items-center px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest font-mono', licenseClass(comp.license)]">
                    {{ comp.license }}
                  </span>
                  <button 
                    @click="openDetail(comp)"
                    class="text-[10px] font-black text-primary hover:text-primary-fg transition-colors uppercase tracking-widest flex items-center gap-1 group/btn"
                  >
                    详情
                    <span class="material-icons-round text-sm group-hover/btn:translate-x-1 transition-transform">chevron_right</span>
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredComponents.length">
              <td colspan="10" class="px-6 py-16 text-center">
                <span class="material-icons-round text-4xl text-slate-300 dark:text-slate-600">search_off</span>
                <p class="text-xs font-black text-slate-400 uppercase tracking-widest mt-3">未找到匹配的组件</p>
              </td>
            </tr>
          </tbody>
        </table>
        
        <!-- Pagination Placeholder -->
        <div class="px-8 py-5 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            共 <span class="text-slate-900 dark:text-white">{{ filteredComponents.length }}</span> 个组件
            <span v-if="filteredComponents.length !== components.length" class="ml-2 normal-case">（已筛选，全部 {{ components.length }} 个）</span>
            <span class="ml-3 normal-case">其中 <span class="text-rose-500 font-black">{{ vulnComponentCount }}</span> 个存在已知漏洞</span>
          </p>
          <div class="flex items-center gap-2">
            <button class="ds-nav-selected w-8 h-8 rounded-lg text-[10px] font-black shadow-lg">1</button>
            <button class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 text-[10px] font-black hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">2</button>
            <button class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 text-[10px] font-black hover:bg-slate-50 dark:hover:bg-slate-800 transition-all font-mono">...</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Tree View (Interactive dependenccy visualization) -->
    <div 
      v-else 
      ref="canvasContainer"
      class="flex-1 min-h-[700px] relative bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden group shadow-inner cursor-grab active:cursor-grabbing"
      @mousedown="startPan"
      @mousemove="handleGlobalMove"
      @mouseup="handleGlobalUp"
      @mouseleave="handleGlobalUp"
      @wheel="handleWheel"
    >
      <!-- Infinite Canvas Grid Background -->
      <div 
        class="absolute inset-0 pointer-events-none"
        :style="{ 
          backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          color: 'rgba(148, 163, 184, 0.1)',
          transform: `translate(${canvasX}px, ${canvasY}px) scale(${canvasZoom})`,
          transformOrigin: '0 0',
          transition: isAnimating ? 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)' : 'none'
        }"
      ></div>
      
      <!-- Transformable Content Area -->
      <!-- 内容层 pointer-events-none，让拖拽空白处的事件穿透到画布容器上触发平移；
           内部节点元素单独加 pointer-events-auto 恢复点击/拖拽 -->
      <div 
        ref="canvasContent"
        class="absolute inset-0 pointer-events-none"
        :style="{ 
          transform: `translate(${canvasX}px, ${canvasY}px) scale(${canvasZoom})`,
          transformOrigin: '0 0',
          transition: isAnimating ? 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)' : 'none'
        }"
      >
        <div class="relative w-full h-full">
          <svg class="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <defs>
              <linearGradient id="linkGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="currentColor" stop-opacity="0.2" />
                <stop offset="100%" stop-color="currentColor" stop-opacity="0.5" />
              </linearGradient>
            </defs>
            <path 
              v-for="(link, idx) in visibleLinks" 
              :key="`link-${idx}`" 
              :d="generatePath(link.source, link.target)" 
              class="fill-none stroke-slate-300 dark:stroke-slate-700 stroke-[2.5px] transition-all duration-300 hover:stroke-primary/40"
            />
          </svg>
          
          <!-- Root Node -->
          <div 
            class="absolute select-none pointer-events-auto"
            :style="{ 
              top: rootNode.y + (rootNode.offsetY || 0) + 'px', 
              left: rootNode.x + (rootNode.offsetX || 0) + 'px',
              transition: isDragging ? 'none' : 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
            }"
            @mousedown.stop="startNodeDrag($event, 'root')"
            @mouseup.stop="handleNodeClick($event, rootNode)"
          >
            <div class="w-60 h-20 bg-slate-900 dark:bg-black rounded-xl shadow-2xl border border-slate-700 flex items-center p-4 ring-4 ring-primary/5 cursor-move active:scale-[0.98] transition-transform">
              <div class="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center text-white mr-4">
                <span class="material-icons-round">dataset</span>
              </div>
              <div>
                <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 opacity-70">Root Project</p>
                <p class="text-xs font-black text-white tracking-tight">{{ rootNode.name }}</p>
              </div>
            </div>
          </div>
          
          <!-- Children & Sub-children Nodes -->
          <div 
            v-for="node in visibleNodes" 
            :key="node.id" 
            class="absolute select-none pointer-events-auto"
            :style="{ 
              top: node.y  + 'px', 
              left: node.x + 'px',
              transition: (isDragging && draggedNodeId === node.id) ? 'none' : 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
            }"
            @mousedown.stop="startNodeDrag($event, node.id)"
            @mouseup.stop="handleNodeClick($event, node)"
          >
            <div 
              :class="[
                'w-64 h-20 bg-white dark:bg-surface-dark rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 flex items-center p-4 cursor-move hover:border-primary transition-all group/node ring-offset-4 hover:ring-2 ring-primary/20 active:scale-[0.98]',
                node.isExpanded ? 'border-primary ring-2 ring-primary/10' : '',
                (isDragging && draggedNodeId === node.id) ? 'opacity-80 scale-105 z-50' : ''
              ]"
            >
              <div :class="['w-10 h-10 rounded-lg flex items-center justify-center mr-4 group-hover/node:scale-110 transition-transform shadow-sm', node.iconBg]">
                <span :class="['material-icons-round text-lg', node.iconColor]">{{ node.icon }}</span>
              </div>
              <div class="flex-1 overflow-hidden">
                 <p class="text-xs font-black text-slate-900 dark:text-white tracking-tight truncate">{{ node.name }}</p>
                 <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{{ node.version }}</p>
              </div>
              <div class="flex items-center gap-2">
                <div v-if="node.hasVuln" class="w-2 h-2 rounded-full bg-rose-500 animate-pulse ring-4 ring-rose-500/20"></div>
                <div 
                  v-if="node.children && node.children.length > 0" 
                  class="text-slate-400 hover:text-primary p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors pointer-events-auto"
                  @click.stop="toggleNode(node)"
                  @mousedown.stop
                  @mouseup.stop
                >
                  <span class="material-icons-round text-lg transition-transform duration-300" :class="{ 'rotate-180': node.isExpanded }">
                    {{ node.isExpanded ? 'remove_circle_outline' : 'add_circle_outline' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Controls -->
      <div class="absolute bottom-6 left-6 flex flex-col gap-2">
        <div class="bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-1">
          <button @click="zoomIn" class="p-3 text-slate-400 hover:text-primary transition-colors"><span class="material-icons-round text-sm">add</span></button>
          <div class="h-px bg-slate-100 dark:bg-slate-700 mx-2"></div>
          <button @click="zoomOut" class="p-3 text-slate-400 hover:text-primary transition-colors"><span class="material-icons-round text-sm">remove</span></button>
        </div>
        <button 
          @click="fitView"
          class="bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-3 text-slate-400 hover:text-primary transition-all active:scale-90"
        >
          <span class="material-icons-round text-sm">center_focus_strong</span>
        </button>
      </div>
    </div>

    <!-- Detail Drawer (Unified Style) -->
    <SbomDetailDrawer 
      :show="showDetailDrawer" 
      :component="selectedComponent || {}" 
      @close="showDetailDrawer = false"
      @open-projects="openProjectsFromDrawer"
    />

    <!-- 关联项目清单弹窗：该组件被哪些项目引用 -->
    <transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 pb-10"
      enter-to-class="opacity-100 pb-0"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100 pb-0"
      leave-to-class="opacity-0 pb-10"
    >
      <div v-if="showProjectsModal" class="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-md" @click="showProjectsModal = false"></div>
        <div class="relative w-full max-w-md bg-white dark:bg-surface-dark rounded-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] border border-slate-200 dark:border-slate-800 overflow-hidden transform-gpu flex flex-col max-h-[70vh]">
          <!-- Modal Header -->
          <div class="p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between shrink-0 bg-slate-50/30 dark:bg-slate-900/30">
            <div class="min-w-0">
              <h3 class="text-lg font-black text-slate-900 dark:text-white tracking-tight">引用该组件的项目</h3>
              <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5 truncate">{{ modalComponent.name }} · {{ (modalComponent.projects || []).length }} 个项目</p>
            </div>
            <button @click="showProjectsModal = false" class="w-9 h-9 shrink-0 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-400 hover:text-primary transition-all shadow-sm">
              <span class="material-icons-round text-lg">close</span>
            </button>
          </div>

          <!-- Modal Body -->
          <div class="p-4 overflow-y-auto custom-scrollbar space-y-2">
            <div
              v-for="p in (modalComponent.projects || [])"
              :key="p.org + '/' + p.name"
              class="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl border border-transparent hover:border-slate-100 dark:hover:border-slate-700 flex items-center gap-4 group transition-all cursor-pointer"
            >
              <div class="size-10 rounded-lg bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-center text-slate-400 group-hover:text-primary group-hover:border-primary/20 transition-all">
                <span class="material-symbols-outlined text-xl">folder</span>
              </div>
              <div class="flex-1 overflow-hidden">
                <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest opacity-70 truncate">{{ p.org }}</p>
                <p class="text-sm font-black text-slate-900 dark:text-white tracking-tight truncate">{{ p.name }}</p>
              </div>
              <span class="material-icons-round text-slate-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity">open_in_new</span>
            </div>

            <div v-if="!(modalComponent.projects || []).length" class="py-12 text-center">
              <span class="material-icons-round text-4xl text-slate-300 dark:text-slate-600">folder_off</span>
              <p class="text-xs font-black text-slate-400 uppercase tracking-widest mt-3">暂无项目引用该组件</p>
            </div>
          </div>

          <!-- Modal Footer -->
          <div class="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0 flex gap-3">
            <button class="flex-1 py-3 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-100 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
              <span class="material-icons-round text-sm">download</span>
              导出清单
            </button>
            <button @click="showProjectsModal = false" class="ds-btn-ghost flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all">关闭窗口</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import ViewSelector from './ViewSelector.vue'
import SbomDetailDrawer from './SbomDetailDrawer.vue'
import AlertBanner from './AlertBanner.vue'

export default {
  name: 'SbomAnalysis',
  components: {
    ViewSelector,
    SbomDetailDrawer,
    AlertBanner
  },
  props: {
    selectedView: {
      type: Object,
      required: true
    }
  },
  emits: ['view-change'],
  data() {
    return {
      showAssetAlert: true,
      viewMode: 'table',
      selectedComponent: null,
      showDetailDrawer: false,
      showProjectsModal: false,
      modalComponent: {},
      // Canvas States
      canvasX: 200,
      canvasY: 150,
      canvasZoom: 0.9,
      isPanning: false,
      panStartX: 0,
      panStartY: 0,
      // Node Dragging States
      isDragging: false,
      draggedNodeId: null,
      dragStartX: 0,
      dragStartY: 0,
      initialOffsetX: 0,
      initialOffsetY: 0,
      dragThreshold: 5,
      hasMovedSignificant: false,
      isAnimating: false,
      searchQuery: '',
      // all = 列全部组件（SBOM 本义）；vuln = 只看有漏洞的组件
      vulnFilter: 'all',
      components: [
        {
          name: 'cxf-rt-transports-http',
          groupId: 'org.apache.cxf',
          vendor: 'org.apache.cxf',
          ecosystem: 'maven',
          language: 'Java',
          packageManager: 'Maven',
          version: '3.1.2',
          recommendedVersion: '3.6.9',
          latestVersion: '3.6.9',
          releaseDate: '2016-08-23',
          license: 'Apache-2.0',
          vuln: { critical: 1, high: 1, medium: 1, low: 0 },
          projects: [
            { org: 'Cloud Services Team', name: 'cloud-compute-engine' },
            { org: 'Infrastructure & SRE', name: 'k8s-operator-utils' },
            { org: 'Core Platform Group', name: 'atomgit-core' }
          ],
          vulnerabilities: [
            {
              cve: 'CVE-2018-8039',
              cwe: 'CWE-295',
              cweText: '证书验证不当',
              cvssText: 'CVSS 3.0 基础分 8.1（高危）',
              cvssVector: 'CVSS:3.0/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H',
              severity: '高危',
              severityClass: 'bg-amber-500 text-white',
              publishedAt: '2018-08-02',
              lastSync: '2026-05-01',
              vector: [
                { label: '攻击向量', value: '网络' },
                { label: '攻击复杂度', value: '高' },
                { label: '用户交互', value: '无' },
                { label: '需要特殊权限', value: '无' }
              ],
              description: 'Apache CXF 在 TLS 主机名校验与 HTTP 客户端委托场景下未正确传播校验结果，客户端在特定配置下可能遭受中间人攻击。',
              extraInfo: [
                'CWE：CWE-295（证书验证不当）',
                'CVSS 向量（示例）：CVSS:3.0/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H',
                '披露 / 更新时间：2018-08-02（示例）'
              ],
              reference: 'https://nvd.nist.gov/vuln/detail/CVE-2018-8039',
              fixVersion: '3.6.9+',
              fixCompat: '需评估 TLS/HTTP 客户端配置；建议先在预发验证',
              fixAdvice: '升级 cxf-rt-transports-http 至 3.6.9+；若暂时无法升级，按厂商公告评估临时缓解（如强制 TLS 校验策略）。关联建议 ID：FIX-002。'
            }
          ]
        },
        {
          name: 'okhttp',
          groupId: 'com.squareup.okhttp3',
          vendor: 'com.squareup.okhttp3',
          ecosystem: 'maven',
          language: 'Java',
          packageManager: 'Maven',
          version: '3.6.0',
          recommendedVersion: '5.2.3',
          latestVersion: '5.2.3',
          releaseDate: '2017-01-11',
          license: 'Apache-2.0',
          vuln: { critical: 0, high: 0, medium: 1, low: 0 },
          projects: [
            { org: 'Frontend Platform', name: 'atomgit-ui' },
            { org: 'Core Platform Group', name: 'atomgit-core' }
          ],
          vulnerabilities: [
            {
              cve: 'CVE-2023-3635',
              cwe: 'CWE-400',
              cweText: '资源耗尽',
              cvssText: 'CVSS 3.1 基础分 5.3（中危）',
              cvssVector: '',
              severity: '中危',
              severityClass: 'bg-primary text-white',
              publishedAt: '2023-07-11',
              lastSync: '2026-05-01',
              vector: [
                { label: '攻击向量', value: '网络' },
                { label: '攻击复杂度', value: '低' },
                { label: '用户交互', value: '无' },
                { label: '需要特殊权限', value: '无' }
              ],
              description: 'Gzip 解压路径在处理特制压缩流时可能抛出异常，导致请求处理中断（以漏洞库为准）。',
              extraInfo: [
                'CWE：CWE-400（资源耗尽）',
                '披露 / 更新时间：2023-07-11（示例）'
              ],
              reference: 'https://nvd.nist.gov/vuln/detail/CVE-2023-3635',
              fixVersion: '5.2.3+',
              fixCompat: '兼容（建议执行回归测试）',
              fixAdvice: '升级 okhttp 至 5.2.3+；升级后执行回归测试并复扫。关联建议 ID：FIX-004。'
            }
          ]
        },
        {
          name: 'spring-messaging',
          groupId: 'org.springframework',
          vendor: 'org.springframework',
          ecosystem: 'maven',
          language: 'Java',
          packageManager: 'Maven',
          version: '4.3.7.RELEASE',
          recommendedVersion: '7.0.1',
          latestVersion: '7.0.1',
          releaseDate: '2016-06-30',
          license: 'eCos-2.0',
          vuln: { critical: 1, high: 0, medium: 1, low: 0 },
          projects: [
            { org: 'Legacy Systems', name: 'legacy-parser' },
            { org: 'Cloud Services Team', name: 'cloud-compute-engine' }
          ],
          vulnerabilities: [
            {
              cve: 'CVE-2018-1275',
              cwe: 'CWE-502',
              cweText: '不可信数据的反序列化',
              cvssText: 'CVSS 3.1 基础分 9.8（严重）',
              cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
              severity: '超危',
              severityClass: 'bg-rose-500 text-white',
              publishedAt: '2018-04-12',
              lastSync: '2026-05-01',
              vector: [
                { label: '攻击向量', value: '网络' },
                { label: '攻击复杂度', value: '低' },
                { label: '用户交互', value: '无' },
                { label: '需要特殊权限', value: '无' }
              ],
              description: 'Spring Framework 在特定配置下通过 STOMP over WebSocket 处理消息时存在安全缺陷，攻击者可能构造恶意 payload 导致远程执行未授权操作。',
              extraInfo: [
                'CWE：CWE-502（不可信数据的反序列化）等（以漏洞库为准）',
                'CVSS 向量（示例）：CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
                '披露 / 更新时间：2018-04-12 · 条目最后同步 2026-05-01（示例）'
              ],
              reference: 'https://nvd.nist.gov/vuln/detail/CVE-2018-1275',
              fixVersion: '7.0.1+',
              fixCompat: '兼容（建议执行回归测试）',
              fixAdvice: '升级 spring-messaging 至 7.0.1+；升级后执行回归测试并复扫。关联建议 ID：FIX-001。'
            },
            {
              cve: 'CVE-2024-38828',
              cwe: 'CWE-287',
              cweText: '认证绕过',
              cvssText: 'CVSS 3.x 基础分 5.3（中危）',
              cvssVector: '',
              severity: '中危',
              severityClass: 'bg-primary text-white',
              publishedAt: '2024-09-10',
              lastSync: '2026-05-01',
              vector: [
                { label: '攻击向量', value: '网络' },
                { label: '攻击复杂度', value: '低' },
                { label: '用户交互', value: '无' },
                { label: '需要特殊权限', value: '低（示例）' }
              ],
              description: 'Spring WebMVC 在处理特定请求时可能绕过认证限制，导致信息泄漏或权限提升。（示例描述，实际内容以漏洞库为准）',
              extraInfo: [
                'CWE：CWE-287（认证绕过）',
                '披露 / 更新时间：2024-09-10（示例）'
              ],
              reference: 'https://nvd.nist.gov/vuln/detail/CVE-2024-38828',
              fixVersion: '7.0.1+',
              fixCompat: '兼容（建议执行回归测试）',
              fixAdvice: '升级 spring-webmvc 至 7.0.1+；升级后执行回归测试并复扫。关联建议 ID：FIX-003。'
            }
          ]
        },
        {
          name: 'spring-webmvc',
          groupId: 'org.springframework',
          vendor: 'org.springframework',
          ecosystem: 'maven',
          language: 'Java',
          packageManager: 'Maven',
          version: '4.3.7.RELEASE',
          recommendedVersion: '7.0.1',
          latestVersion: '7.0.1',
          releaseDate: '2016-06-30',
          license: 'eCos-2.0',
          vuln: { critical: 1, high: 1, medium: 1, low: 1 },
          projects: [
            { org: 'Legacy Systems', name: 'legacy-parser' },
            { org: 'Legacy Systems', name: 'old-worker-node' },
            { org: 'Core Platform Group', name: 'atomgit-core' },
            { org: 'AI & Data Intelligence', name: 'training-scripts-llm' }
          ],
          vulnerabilities: [
            {
              cve: 'CVE-2018-1275',
              cwe: 'CWE-502',
              cweText: '不可信数据的反序列化',
              cvssText: 'CVSS 3.1 基础分 9.8（严重）',
              cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
              severity: '超危',
              severityClass: 'bg-rose-500 text-white',
              publishedAt: '2018-04-12',
              lastSync: '2026-05-01',
              vector: [
                { label: '攻击向量', value: '网络' },
                { label: '攻击复杂度', value: '低' },
                { label: '用户交互', value: '无' },
                { label: '需要特殊权限', value: '无' }
              ],
              description: 'Spring Framework 在特定配置下通过 STOMP over WebSocket 处理消息时存在安全缺陷，攻击者可能构造恶意 payload 导致远程执行未授权操作。',
              extraInfo: [
                'CWE：CWE-502（不可信数据的反序列化）等（以漏洞库为准）',
                'CVSS 向量（示例）：CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
                '披露 / 更新时间：2018-04-12 · 条目最后同步 2026-05-01（示例）'
              ],
              reference: 'https://nvd.nist.gov/vuln/detail/CVE-2018-1275',
              fixVersion: '7.0.1+',
              fixCompat: '兼容（建议执行回归测试）',
              fixAdvice: '升级 spring-webmvc 至 7.0.1+；升级后执行回归测试并复扫。关联建议 ID：FIX-001。'
            },
            {
              cve: 'CVE-2024-38828',
              cwe: 'CWE-287',
              cweText: '认证绕过',
              cvssText: 'CVSS 3.x 基础分 5.3（中危）',
              cvssVector: '',
              severity: '中危',
              severityClass: 'bg-primary text-white',
              publishedAt: '2024-09-10',
              lastSync: '2026-05-01',
              vector: [
                { label: '攻击向量', value: '网络' },
                { label: '攻击复杂度', value: '低' },
                { label: '用户交互', value: '无' },
                { label: '需要特殊权限', value: '低（示例）' }
              ],
              description: 'Spring WebMVC 在处理特定请求时可能绕过认证限制，导致信息泄漏或权限提升。（示例描述，实际内容以漏洞库为准）',
              extraInfo: [
                'CWE：CWE-287（认证绕过）',
                '披露 / 更新时间：2024-09-10（示例）'
              ],
              reference: 'https://nvd.nist.gov/vuln/detail/CVE-2024-38828',
              fixVersion: '7.0.1+',
              fixCompat: '兼容（建议执行回归测试）',
              fixAdvice: '升级 spring-webmvc 至 7.0.1+；升级后执行回归测试并复扫。关联建议 ID：FIX-003。'
            }
          ]
        },
        {
          name: 'jackson-databind',
          groupId: 'com.fasterxml.jackson.core',
          vendor: 'com.fasterxml.jackson.core',
          ecosystem: 'maven',
          language: 'Java',
          packageManager: 'Maven',
          version: '2.15.2',
          recommendedVersion: '2.15.2',
          latestVersion: '2.15.2',
          releaseDate: '2023-07-05',
          license: 'Apache-2.0',
          vuln: { critical: 0, high: 0, medium: 0, low: 0 },
          projects: [
            { org: 'Core Platform Group', name: 'atomgit-core' },
            { org: 'Cloud Services Team', name: 'cloud-compute-engine' }
          ],
          vulnerabilities: []
        },
        {
          name: 'commons-lang3',
          groupId: 'org.apache.commons',
          vendor: 'org.apache.commons',
          ecosystem: 'maven',
          language: 'Java',
          packageManager: 'Maven',
          version: '3.14.0',
          recommendedVersion: '3.14.0',
          latestVersion: '3.14.0',
          releaseDate: '2023-09-18',
          license: 'Apache-2.0',
          vuln: { critical: 0, high: 0, medium: 0, low: 0 },
          projects: [
            { org: 'Infrastructure & SRE', name: 'terraform-modules' }
          ],
          vulnerabilities: []
        },
        {
          name: 'slf4j-api',
          groupId: 'org.slf4j',
          vendor: 'org.slf4j',
          ecosystem: 'maven',
          language: 'Java',
          packageManager: 'Maven',
          version: '2.0.9',
          recommendedVersion: '2.0.9',
          latestVersion: '2.0.9',
          releaseDate: '2023-09-15',
          license: 'MIT',
          vuln: { critical: 0, high: 0, medium: 0, low: 0 },
          projects: [
            { org: 'Core Platform Group', name: 'atomgit-core' },
            { org: 'Frontend Platform', name: 'atomgit-ui' },
            { org: 'Infrastructure & SRE', name: 'k8s-operator-utils' }
          ],
          vulnerabilities: []
        }
      ],
      rootNode: {
        id: 'root',
        name: 'AtomGit-Enterprise-Core',
        x: 0,
        y: 200,
        offsetX: 0,
        offsetY: 0,
        children: ['spring-boot-web', 'fastjson', 'lodash']
      },
      treeData: {
        'spring-boot-web': {
          id: 'spring-boot-web',
          name: 'spring-boot-starter-web', 
          version: 'v2.7.5', 
          icon: 'vignette', 
          iconBg: 'bg-emerald-50 dark:bg-emerald-900/20', 
          iconColor: 'text-emerald-500',
          hasVuln: false,
          isExpanded: true,
          offsetX: 0,
          offsetY: 0,
          children: ['spring-boot-json', 'tomcat-embed']
        },
        'spring-boot-json': {
          id: 'spring-boot-json',
          name: 'spring-boot-starter-json', 
          version: 'v2.7.5', 
          icon: 'data_object', 
          iconBg: 'bg-blue-50 dark:bg-blue-900/20', 
          iconColor: 'text-blue-500',
          isExpanded: true,
          children: ['jackson-databind']
        },
        'jackson-databind': {
          id: 'jackson-databind',
          name: 'jackson-databind',
          version: 'v2.13.4',
          icon: 'schema',
          iconBg: 'bg-indigo-50 dark:bg-indigo-900/20',
          iconColor: 'text-indigo-500',
          isExpanded: true,
          children: ['jackson-core', 'jackson-annotations']
        },
        'jackson-core': {
          id: 'jackson-core',
          name: 'jackson-core',
          version: 'v2.13.4',
          icon: 'memory',
          iconBg: 'bg-slate-100 dark:bg-slate-800',
          iconColor: 'text-slate-500',
          isExpanded: true,
          children: ['jackson-parent']
        },
        'jackson-parent': {
          id: 'jackson-parent',
          name: 'jackson-parent',
          version: 'v2.13',
          icon: 'account_tree',
          iconBg: 'bg-slate-100 dark:bg-slate-800',
          iconColor: 'text-slate-400',
          isExpanded: false,
          children: ['oss-parent']
        },
        'oss-parent': {
          id: 'oss-parent',
          name: 'oss-parent',
          version: 'v9',
          icon: 'hub',
          iconBg: 'bg-slate-50 dark:bg-slate-900',
          iconColor: 'text-slate-400',
          isExpanded: false
        },
        'fastjson': {
          id: 'fastjson',
          name: 'fastjson', 
          version: 'v1.2.68', 
          icon: 'warning', 
          iconBg: 'bg-rose-50 dark:bg-rose-900/20', 
          iconColor: 'text-rose-500',
          hasVuln: true,
          isExpanded: false,
          children: ['commons-lang']
        },
        'lodash': {
          id: 'lodash',
          name: 'lodash', 
          version: 'v4.17.21', 
          icon: 'bolt', 
          iconBg: 'bg-emerald-50 dark:bg-emerald-900/20', 
          iconColor: 'text-emerald-500',
          hasVuln: false,
          isExpanded: false,
          offsetX: 0,
          offsetY: 0
        },
        'tomcat-embed': {
          id: 'tomcat-embed',
          name: 'tomcat-embed-core',
          version: 'v9.0.68',
          icon: 'settings_input_component',
          iconBg: 'bg-slate-100 dark:bg-slate-800',
          iconColor: 'text-slate-500',
          hasVuln: false,
          children: ['tomcat-annotations-api']
        },
        'tomcat-annotations-api': {
          id: 'tomcat-annotations-api',
          name: 'tomcat-annotations-api',
          version: 'v9.0.68',
          icon: 'api',
          iconBg: 'bg-slate-100 dark:bg-slate-800',
          iconColor: 'text-slate-400'
        },
        'commons-lang': {
          id: 'commons-lang',
          name: 'commons-lang3',
          version: 'v3.12.0',
          icon: 'extension',
          iconBg: 'bg-indigo-50 dark:bg-indigo-900/20',
          iconColor: 'text-indigo-500',
          hasVuln: false,
          children: ['commons-parent']
        },
        'commons-parent': {
          id: 'commons-parent',
          name: 'commons-parent',
          version: 'v52',
          icon: 'inventory',
          iconBg: 'bg-slate-100 dark:bg-slate-800',
          iconColor: 'text-slate-400',
          children: ['apache-rat']
        },
        'apache-rat': {
          id: 'apache-rat',
          name: 'apache-rat-plugin',
          version: 'v0.13',
          icon: 'shield',
          iconBg: 'bg-slate-100 dark:bg-slate-800',
          iconColor: 'text-slate-400'
        }
      }
    }
  },
  computed: {
    // 物料统计（全部来自组件清单本身，不引入外部数据）
    sbomStats() {
      const list = this.components
      const ecosystems = new Set(list.map(c => c.ecosystem)).size
      const languages = new Set(list.map(c => c.language)).size
      const needUpgrade = list.filter(c => c.recommendedVersion && c.recommendedVersion !== c.version).length
      return [
        {
          label: '组件总数',
          value: String(list.length),
          unit: 'Components',
          description: '本次扫描解析到的组件',
          icon: 'inventory_2',
          iconColor: 'text-info'
        },
        {
          label: '风险组件',
          value: String(this.vulnComponentCount),
          unit: 'At Risk',
          description: '命中已知漏洞的组件',
          icon: 'warning',
          iconColor: this.vulnComponentCount ? 'text-danger' : 'text-slate-300',
          valueColor: this.vulnComponentCount ? 'text-danger' : 'text-slate-900 dark:text-white'
        },
        {
          label: '建议升级',
          value: String(needUpgrade),
          unit: 'Upgradable',
          description: '推荐版本高于当前版本',
          icon: 'upgrade',
          iconColor: 'text-warning'
        },
        {
          label: '生态 / 语言',
          value: ecosystems + ' / ' + languages,
          unit: '',
          description: '覆盖的包生态与编程语言数',
          icon: 'category',
          iconColor: 'text-primary-fg'
        }
      ]
    },
    // 漏洞总数（四个级别之和）
    vulnTotal() {
      return this.components.reduce((sum, c) => {
        const v = c.vuln || {}
        return sum + (v.critical || 0) + (v.high || 0) + (v.medium || 0) + (v.low || 0)
      }, 0)
    },
    // 漏洞级别分布：超危 / 高危 / 中危 / 低危
    vulnSeverityDistribution() {
      const tot = { critical: 0, high: 0, medium: 0, low: 0 }
      this.components.forEach(c => {
        const v = c.vuln || {}
        tot.critical += v.critical || 0
        tot.high += v.high || 0
        tot.medium += v.medium || 0
        tot.low += v.low || 0
      })
      const total = this.vulnTotal || 1
      return [
        { key: 'critical', label: '超危', barColor: 'bg-danger', textColor: 'text-danger' },
        { key: 'high', label: '高危', barColor: 'bg-warning', textColor: 'text-warning' },
        { key: 'medium', label: '中危', barColor: 'bg-primary', textColor: 'text-primary-fg' },
        { key: 'low', label: '低危', barColor: 'bg-info', textColor: 'text-info' }
      ].map(d => ({
        ...d,
        count: tot[d.key],
        percent: Math.round(tot[d.key] / total * 100)
      }))
    },
    // 许可证分布：按组件声明的许可证归类，数量多的在前
    licenseDistribution() {
      const map = new Map()
      this.components.forEach(c => {
        const key = c.license || '未知'
        map.set(key, (map.get(key) || 0) + 1)
      })
      const total = this.components.length || 1
      const palette = ['bg-info', 'bg-warning', 'bg-primary', 'bg-success', 'bg-danger']
      return [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name, count], i) => ({
          name,
          count,
          barColor: palette[i % palette.length],
          percent: Math.round(count / total * 100)
        }))
    },
    // 有漏洞的组件数（漏洞分布四项之和 > 0 即视为有漏洞）
    vulnComponentCount() {
      return this.components.filter(c => {
        const v = c.vuln || {}
        return (v.critical || 0) + (v.high || 0) + (v.medium || 0) + (v.low || 0) > 0
      }).length
    },
    vulnFilters() {
      return [
        { id: 'all', label: '全部组件', count: this.components.length },
        { id: 'vuln', label: '仅看有漏洞', count: this.vulnComponentCount }
      ]
    },
    filteredComponents() {
      const q = this.searchQuery.trim().toLowerCase()
      let list = this.components
      if (this.vulnFilter === 'vuln') {
        list = list.filter(c => {
          const v = c.vuln || {}
          return (v.critical || 0) + (v.high || 0) + (v.medium || 0) + (v.low || 0) > 0
        })
      }
      if (!q) return list
      return list.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.vendor.toLowerCase().includes(q) ||
        c.license.toLowerCase().includes(q) ||
        c.version.toLowerCase().includes(q) ||
        (c.recommendedVersion || '').toLowerCase().includes(q)
      )
    },
    visibleNodes() {
      const result = []
      
      const processNode = (nodeId, depth, verticalOffset, parentX, parentY) => {
        const node = this.treeData[nodeId]
        if (!node) return 0
        
        const x = (300 * depth) + (node.offsetX || 0)
        const y = parentY + verticalOffset + (node.offsetY || 0)
        
        const newNode = { ...node, x, y }
        result.push(newNode)
        
        if (node.isExpanded && node.children) {
          const childStep = 100
          const startOffset = -((node.children.length - 1) * childStep) / 2
          
          node.children.forEach((childId, index) => {
            processNode(childId, depth + 1, startOffset + (index * childStep), x, y)
          })
        }
      }
      
      const rootX = 0 + (this.rootNode.offsetX || 0)
      const rootY = 200 + (this.rootNode.offsetY || 0)
      const childStep = 120
      const startOffset = -((this.rootNode.children.length - 1) * childStep) / 2
      
      this.rootNode.children.forEach((childId, index) => {
        processNode(childId, 1, startOffset + (index * childStep), rootX, rootY)
      })
      
      return result
    },
    visibleLinks() {
      const links = []
      const nodes = this.visibleNodes
      
      const rootX = this.rootNode.x + (this.rootNode.offsetX || 0)
      const rootY = this.rootNode.y + (this.rootNode.offsetY || 0)
      this.rootNode.children.forEach(childId => {
        const targetNode = nodes.find(n => n.id === childId)
        if (targetNode) {
          links.push({ source: { x: rootX, y: rootY }, target: { x: targetNode.x, y: targetNode.y } })
        }
      })
      
      nodes.forEach(node => {
        if (node.isExpanded && node.children) {
          node.children.forEach(childId => {
            const targetNode = nodes.find(n => n.id === childId)
            if (targetNode) {
              links.push({ source: { x: node.x, y: node.y }, target: { x: targetNode.x, y: targetNode.y } })
            }
          })
        }
      })
      
      return links
    }
  },
  methods: {
    // 漏洞分布四宫格：超危 / 高危 / 中危 / 低危
    vulnCells(comp) {
      const v = comp.vuln || { critical: 0, high: 0, medium: 0, low: 0 }
      return [
        { key: 'c', label: '超危', value: v.critical, cls: v.critical ? 'bg-rose-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400' },
        { key: 'h', label: '高危', value: v.high, cls: v.high ? 'bg-amber-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400' },
        { key: 'm', label: '中危', value: v.medium, cls: v.medium ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400' },
        { key: 'l', label: '低危', value: v.low, cls: v.low ? 'bg-sky-400 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400' }
      ]
    },
    // 许可证着色：强保护红 / 宽松绿 / 弱保护蓝 / 其他黄
    licenseClass(license) {
      if (!license) return 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50'
      if (/GPL|AGPL|eCos/i.test(license)) return 'border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20'
      if (/MIT|Apache|BSD|ISC/i.test(license)) return 'border-emerald-200 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
      if (/MPL|EPL/i.test(license)) return 'border-blue-200 dark:border-blue-900/40 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
      return 'border-amber-200 dark:border-amber-900/40 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20'
    },
    openDetail(comp) {
      this.selectedComponent = comp
      this.showDetailDrawer = true
    },
    // 打开「引用该组件的项目」清单
    openProjectsModal(comp) {
      this.modalComponent = comp
      this.showProjectsModal = true
    },
    // 从详情抽屉跳到项目清单：先关抽屉再开弹窗，避免两层遮罩叠加
    openProjectsFromDrawer() {
      const comp = this.selectedComponent
      this.showDetailDrawer = false
      this.openProjectsModal(comp)
    },
    toggleNode(node) {
      if (node.children && node.children.length > 0) {
        this.treeData[node.id].isExpanded = !this.treeData[node.id].isExpanded
      }
    },
    generatePath(source, target) {
      const startX = source.x + 240
      const startY = source.y + 40
      const endX = target.x
      const endY = target.y + 40
      const cp1x = startX + (endX - startX) * 0.5
      const cp2x = startX + (endX - startX) * 0.5
      return `M ${startX} ${startY} C ${cp1x} ${startY}, ${cp2x} ${endY}, ${endX} ${endY}`
    },
    startPan(event) {
      if (event.target !== event.currentTarget) return 
      this.isPanning = true
      this.panStartX = event.clientX - this.canvasX
      this.panStartY = event.clientY - this.canvasY
    },
    handleWheel(event) {
      event.preventDefault()
      const zoomSpeed = 0.001
      const delta = -event.deltaY
      const newZoom = Math.min(Math.max(0.5, this.canvasZoom + delta * zoomSpeed), 2)
      // 以鼠标位置为缩放原点：保持光标下的画布点在缩放前后位置不变
      const rect = this.$refs.canvasContainer.getBoundingClientRect()
      const mx = event.clientX - rect.left
      const my = event.clientY - rect.top
      const scale = newZoom / this.canvasZoom
      this.canvasX = mx - (mx - this.canvasX) * scale
      this.canvasY = my - (my - this.canvasY) * scale
      this.canvasZoom = newZoom
    },
    startNodeDrag(event, nodeId) {
      this.isDragging = true
      this.draggedNodeId = nodeId
      this.dragStartX = event.clientX
      this.dragStartY = event.clientY
      this.hasMovedSignificant = false
      const node = nodeId === 'root' ? this.rootNode : this.treeData[nodeId]
      this.initialOffsetX = node.offsetX || 0
      this.initialOffsetY = node.offsetY || 0
    },
    handleGlobalMove(event) {
      if (this.isPanning) {
        this.canvasX = event.clientX - this.panStartX
        this.canvasY = event.clientY - this.panStartY
        return
      }
      if (this.isDragging) {
        const dx = (event.clientX - this.dragStartX) / this.canvasZoom
        const dy = (event.clientY - this.dragStartY) / this.canvasZoom
        if (Math.abs(dx) > this.dragThreshold || Math.abs(dy) > this.dragThreshold) {
          this.hasMovedSignificant = true
        }
        const node = this.draggedNodeId === 'root' ? this.rootNode : this.treeData[this.draggedNodeId]
        node.offsetX = this.initialOffsetX + dx
        node.offsetY = this.initialOffsetY + dy
      }
    },
    handleGlobalUp() {
      this.isPanning = false
      this.isDragging = false
      this.draggedNodeId = null
    },
    handleNodeClick(event, node) {
      if (!this.hasMovedSignificant) {
        this.openDetail(node)
      }
      this.isDragging = false
      this.draggedNodeId = null
    },
    zoomIn() {
      this.isAnimating = true
      const newZoom = Math.min(this.canvasZoom + 0.2, 2)
      this.canvasZoom = newZoom
      setTimeout(() => { this.isAnimating = false }, 500)
    },
    zoomOut() {
      this.isAnimating = true
      const newZoom = Math.max(this.canvasZoom - 0.2, 0.5)
      this.canvasZoom = newZoom
      setTimeout(() => { this.isAnimating = false }, 500)
    },
    fitView() {
      if (!this.visibleNodes.length) return
      
      this.isAnimating = true
      
      // Calculate Bounding Box of all nodes
      const nodes = [
        { x: this.rootNode.x + (this.rootNode.offsetX || 0), y: this.rootNode.y + (this.rootNode.offsetY || 0), w: 240, h: 80 },
        ...this.visibleNodes.map(n => ({ x: n.x, y: n.y, w: 256, h: 80 }))
      ]
      
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      nodes.forEach(n => {
        minX = Math.min(minX, n.x); minY = Math.min(minY, n.y)
        maxX = Math.max(maxX, n.x + n.w); maxY = Math.max(maxY, n.y + n.h)
      })
      
      const padding = 60
      const contentWidth = maxX - minX + padding * 2
      const contentHeight = maxY - minY + padding * 2
      
      const container = this.$refs.canvasContainer
      const containerWidth = container.clientWidth
      const containerHeight = container.clientHeight
      
      // Calculate best zoom
      const zoomX = containerWidth / contentWidth
      const zoomY = containerHeight / contentHeight
      const newZoom = Math.min(Math.min(zoomX, zoomY), 1.2) // Cap zoom at 1.2
      
      this.canvasZoom = newZoom
      
      // Calculate center position
      this.canvasX = (containerWidth - (maxX + minX) * newZoom) / 2
      this.canvasY = (containerHeight - (maxY + minY) * newZoom) / 2
      
      setTimeout(() => {
        this.isAnimating = false
      }, 500)
    }
  }
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.15);
  border-radius: 0.75rem;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.3);
}
</style>
