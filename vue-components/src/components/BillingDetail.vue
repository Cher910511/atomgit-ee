<template>
  <div class="space-y-10 animate-in fade-in slide-in-from-right-4 duration-500">
    <!-- Breadcrumb Navigation -->
    <div class="flex items-center gap-3 text-sm">
      <button @click="$emit('back')" class="text-slate-500 dark:text-slate-400 hover:text-primary transition-colors font-bold">
        账单管理
      </button>
      <span class="material-icons-round text-slate-300 text-xs">chevron_right</span>
      <button @click="$emit('back')" class="text-slate-500 dark:text-slate-400 hover:text-primary transition-colors font-bold">
        账单总览
      </button>
      <span class="material-icons-round text-slate-300 text-xs">chevron_right</span>
      <span class="text-slate-900 dark:text-white font-black">{{ billDate }}账单详情</span>
    </div>

    <!-- Page Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{{ billDate }}账单详情</h1>
        <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Billing Detail · Resource Usage Report</p>
      </div>
      <button class="ds-btn-primary px-8 py-4 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3">
        <span class="material-icons-round">download</span>
        下载 PDF 账单
      </button>
    </div>

    <!-- Summary Stats Grid -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl p-6 hover:shadow-lg transition-all group">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover:scale-110 transition-transform">
            <span class="material-icons-round">calendar_month</span>
          </div>
          <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">账单月份</span>
        </div>
        <p class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{{ billDate }}</p>
      </div>

      <div :class="['bg-gradient-to-br rounded-xl p-6 text-white shadow-xl hover:shadow-2xl transition-all group hover:scale-[1.02]', bill && bill.paid ? 'from-emerald-500 to-emerald-600 shadow-emerald-500/20' : 'from-primary to-blue-600 shadow-primary/20']">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
            <span class="material-icons-round">account_balance_wallet</span>
          </div>
          <span class="text-[10px] font-black uppercase tracking-widest opacity-90">应付总额</span>
        </div>
        <p class="text-3xl font-black text-white/100 tracking-tighter italic">{{ totalAmount }}</p>
      </div>

      <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl p-6 hover:shadow-lg transition-all group">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
            <span class="material-icons-round">check_circle</span>
          </div>
          <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">状态</span>
        </div>
        <span :class="['inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border', bill && bill.paid ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900']">
          <span :class="['w-1.5 h-1.5 rounded-full animate-pulse', bill && bill.paid ? 'bg-emerald-500' : 'bg-amber-500']"></span>
          {{ statusLabel }}
        </span>
      </div>

      <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl p-6 hover:shadow-lg transition-all group">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover:scale-110 transition-transform">
            <span class="material-icons-round">schedule</span>
          </div>
          <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">支付日期</span>
        </div>
        <p class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{{ bill ? (bill.payDate || (bill.paid ? '已结清' : '待支付')) : '--' }}</p>
      </div>
    </div>

    <!-- Fee Details Table -->
    <div class="space-y-6">
      <div class="flex items-center justify-between px-2">
        <div>
          <h3 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">费用明细</h3>
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Resource Usage Breakdown</p>
        </div>
        <div class="flex items-center gap-3">
          <div class="relative group">
            <span class="material-icons-round absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg group-focus-within:text-primary transition-colors"></span>
            <input 
              v-model="searchQuery"
              type="text" 
              placeholder="搜索费用项..."
              class="pl-12 pr-4 py-3 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl text-sm font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm w-64"
            />
          </div>
          <button class="p-3 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-400 hover:text-primary transition-all shadow-sm">
            <span class="material-icons-round">filter_list</span>
          </button>
        </div>
      </div>

      <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50/50 dark:bg-slate-800/50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100 dark:border-slate-800">
              <th class="px-8 py-5">费用项</th>
              <th class="px-8 py-5 text-right">计费单价</th>
              <th class="px-8 py-5 text-right">使用量/规格</th>
              <th class="px-8 py-5 text-right">折扣/抵扣</th>
              <th class="px-8 py-5 text-right">应付小计</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="item in displayFeeItems" :key="item.name" class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group">
              <td class="px-8 py-6">
                <div class="flex items-center gap-4">
                  <div :class="['w-12 h-12 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform', item.iconBg]">
                    <span :class="['material-icons-round text-xl', item.iconColor]">{{ item.icon }}</span>
                  </div>
                  <div>
                    <p class="text-sm font-black text-slate-900 dark:text-white tracking-tight">{{ item.name }}</p>
                    <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{{ item.desc }}</p>
                  </div>
                </div>
              </td>
              <td class="px-8 py-6 text-right">
                <span class="text-sm font-bold text-slate-600 dark:text-slate-300 font-mono">{{ item.price }}</span>
              </td>
              <td class="px-8 py-6 text-right">
                <span class="text-sm font-black text-slate-900 dark:text-white">{{ item.usage }}</span>
              </td>
              <td class="px-8 py-6 text-right">
                <span :class="['text-sm font-black', item.discount === '¥0.00' ? 'text-slate-300' : 'text-emerald-500']">{{ item.discount }}</span>
              </td>
              <td class="px-8 py-6 text-right">
                <span class="text-sm font-black text-slate-900 dark:text-white font-mono italic">{{ item.total }}</span>
              </td>
            </tr>
          </tbody>
          <tr v-if="displayFeeItems.length === 0">
            <td colspan="5" class="px-8 py-12 text-center text-slate-400 dark:text-slate-600">
              <div class="flex flex-col items-center gap-3">
                <span class="material-icons-round text-4xl opacity-50">receipt_long</span>
                <span class="text-xs font-bold uppercase tracking-widest">暂无费用明细数据</span>
              </div>
            </td>
          </tr>
          <tfoot class="bg-slate-50 dark:bg-slate-800/50 border-t-2 border-slate-200 dark:border-slate-700">
            <tr>
              <td colspan="4" class="px-8 py-6 text-right text-sm font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">合计</td>
              <td class="px-8 py-6 text-right text-2xl font-black text-primary tracking-tight italic">{{ totalAmount }}</td>
            </tr>
          </tfoot>
        </table>

        <!-- 数据统计（示例明细不足一页，无需分页控件，仅展示真实条数） -->
        <div class="px-8 py-6 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            共 <span class="text-slate-900 dark:text-white">{{ displayFeeItems.length }}</span> 条记录
          </p>
        </div>
      </div>
    </div>

    <!-- Helper Info -->
    <div class="flex items-start gap-3 p-6 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800">
      <span class="material-icons-round text-slate-400 text-lg mt-0.5">info</span>
      <p class="text-xs text-slate-500 dark:text-slate-400 font-bold leading-relaxed">
        账单数据可能会有 2-4 小时的延迟。如有疑问，请联系企业客服。
      </p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'BillingDetail',
  props: {
    // 账单对象：必须由 BillingCenter 传入（showBillDetail），否则禁止渲染详情
    bill: {
      type: Object,
      default: null
    }
  },
  emits: ['back'],
  data() {
    return {
      searchQuery: '',
      feeItems: [
        {
          name: 'Git 存储',
          desc: 'Standard Storage',
          icon: 'storage',
          iconBg: 'bg-orange-50 dark:bg-orange-900/30',
          iconColor: 'text-orange-500',
          price: '¥0.50 / GB / 月',
          usage: '1.2 TB',
          discount: '-¥100.00',
          total: '¥500.00'
        },
        {
          name: '流水线运行时长',
          desc: 'CI/CD Runner Linux',
          icon: 'rocket_launch',
          iconBg: 'bg-blue-50 dark:bg-blue-900/30',
          iconColor: 'text-blue-500',
          price: '¥0.15 / 分钟',
          usage: '15,000 分钟',
          discount: '¥0.00',
          total: '¥2,250.00'
        },
        {
          name: 'AI Token 消耗',
          desc: 'Generative AI Model V4',
          icon: 'smart_toy',
          iconBg: 'bg-purple-50 dark:bg-purple-900/30',
          iconColor: 'text-purple-500',
          price: '¥0.02 / 1k Tokens',
          usage: '5,000,000',
          discount: '-¥50.00',
          total: '¥50.00'
        },
        {
          name: 'LFS 大文件存储',
          desc: 'Large File Storage',
          icon: 'cloud_sync',
          iconBg: 'bg-teal-50 dark:bg-teal-900/30',
          iconColor: 'text-teal-500',
          price: '¥0.40 / GB / 月',
          usage: '500 GB',
          discount: '¥0.00',
          total: '¥200.00'
        },
        {
          name: 'API 调用 (高级版)',
          desc: 'Enterprise API Gateway',
          icon: 'api',
          iconBg: 'bg-slate-100 dark:bg-slate-700',
          iconColor: 'text-slate-600 dark:text-slate-300',
          price: '¥100 / 万次',
          usage: '94.5 万次',
          discount: '-¥500.00',
          total: '¥8,950.00'
        }
      ]
    }
  },
  computed: {
    // 未传入账单对象时禁止进入详情视图
    hasBill() {
      return !!this.bill
    },
    billDate() {
      return this.bill ? this.bill.month : ''
    },
    totalAmount() {
      if (!this.bill) return '¥ 0.00'
      return `¥ ${Number(this.bill.amount || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    },
    statusLabel() {
      return this.bill && this.bill.paid ? '已结清' : '待支付'
    },
    // 优先使用账单对象自带的明细，无明细时回退到示例费用项
    displayFeeItems() {
      return (this.bill && Array.isArray(this.bill.feeItems) && this.bill.feeItems.length > 0) ? this.bill.feeItems : this.feeItems
    }
  }
}
</script>
