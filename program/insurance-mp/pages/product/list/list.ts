import { Product, ProductType } from '../../../api/product';
import { getProductList } from '../../../api/product';
import { getCompareLimit, MEMBER_LEVEL_CONFIG } from '../../../utils/permission';
import { getStorage, setStorage } from '../../../utils/storage';

// 分类Tab数据
const TABS = [
  { title: '全部', value: '' as ProductType | '' },
  { title: '重疾险', value: 'critical_illness' as ProductType },
  { title: '增额寿', value: 'whole_life' as ProductType },
  { title: '年金险', value: 'annuity' as ProductType },
];

Page({
  data: {
    tabs: TABS,
    activeTab: 0,
    products: [] as Product[],
    page: 1,
    pageSize: 10,
    hasMore: true,
    loading: false,
    refreshing: false,
    keyword: '',
    error: '',
    compareMode: false,
    compareList: [] as Array<{ id: string; name: string; companyName: string; logo?: string }>,
    showCompareBar: false,
    maxCompareCount: MEMBER_LEVEL_CONFIG.free.compareLimit,
  },

  onLoad(options: Record<string, string>) {
    // 从URL参数获取类型
    if (options.type) {
      const tabIndex = TABS.findIndex((tab) => tab.value === options.type);
      if (tabIndex > -1) {
        this.setData({ activeTab: tabIndex });
      }
    }

    // 对比模式
    if (options.compareMode === 'true') {
      this.setData({ compareMode: true });
    }

    // 获取会员等级对应的对比限制
    const maxCount = getCompareLimit();
    this.setData({ maxCompareCount: maxCount });

    // 加载已保存的对比列表
    this.loadCompareList();

    // 加载产品列表
    this.loadProducts(true);
  },

  onShow() {
    // 刷新对比限制
    const maxCount = getCompareLimit();
    if (maxCount !== this.data.maxCompareCount) {
      this.setData({ maxCompareCount: maxCount });
    }
  },

  onPullDownRefresh() {
    this.setData({ refreshing: true });
    this.loadProducts(true).finally(() => {
      wx.stopPullDownRefresh();
      this.setData({ refreshing: false });
    });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadProducts(false);
    }
  },

  // 加载产品列表
  async loadProducts(reset: boolean = false) {
    if (this.data.loading) return;

    const page = reset ? 1 : this.data.page;
    const { pageSize, activeTab, keyword } = this.data;
    const type = TABS[activeTab].value;

    this.setData({ loading: true, error: '' });

    try {
      // 只用接口真实返回的数据，接口失败时保持为空并提示，不用演示产品顶替
      const result = await getProductList({
        type: type || undefined,
        keyword: keyword || undefined,
        page,
        pageSize,
      });

      const newProducts = reset ? result.list : [...this.data.products, ...result.list];

      this.setData({
        products: newProducts,
        page: page + 1,
        hasMore: result.hasMore,
        loading: false,
      });
    } catch (error) {
      console.error('加载产品列表失败:', error);
      this.setData({
        products: reset ? [] : this.data.products,
        loading: false,
        error: '产品列表加载失败，请下拉刷新重试',
      });
    }
  },

  // Tab切换
  onTabChange(e: WechatMiniprogram.TouchEvent) {
    const { index } = e.detail;
    this.setData({ activeTab: index });
    this.loadProducts(true);
  },

  // 搜索
  onSearch(e: WechatMiniprogram.TouchEvent) {
    const { value } = e.detail;
    this.setData({ keyword: value });
    this.loadProducts(true);
  },

  // 搜索取消
  onSearchCancel() {
    this.setData({ keyword: '' });
    this.loadProducts(true);
  },

  // 切换对比模式
  onToggleCompareMode() {
    const { compareMode } = this.data;
    this.setData({ compareMode: !compareMode });
  },

  // 对比选择变化
  onCompareChange(e: WechatMiniprogram.TouchEvent) {
    const { product, checked } = e.detail;
    const { compareList, maxCompareCount } = this.data;

    if (checked) {
      // 检查是否超过限制
      if (compareList.length >= maxCompareCount) {
        wx.showToast({
          title: `最多选择${maxCompareCount}款产品`,
          icon: 'none',
        });
        return;
      }

      // 检查是否已存在
      if (compareList.some((item) => item.id === product.id)) {
        return;
      }

      const newList = [
        ...compareList,
        {
          id: product.id,
          name: product.name,
          companyName: product.companyName,
          logo: product.companyLogo,
        },
      ];

      this.setData({
        compareList: newList,
        showCompareBar: true,
      });
      this.saveCompareList(newList);
    } else {
      const newList = compareList.filter((item) => item.id !== product.id);
      this.setData({
        compareList: newList,
        showCompareBar: newList.length > 0,
      });
      this.saveCompareList(newList);
    }
  },

  // 检查产品是否在对比列表中
  isInCompareList(productId: string): boolean {
    return this.data.compareList.some((item) => item.id === productId);
  },

  // 保存对比列表
  saveCompareList(list: Array<{ id: string; name: string; companyName: string; logo?: string }>) {
    setStorage('compareList', list);
  },

  // 加载对比列表
  loadCompareList() {
    const list = getStorage<Array<{ id: string; name: string; companyName: string; logo?: string }>>('compareList') || [];
    this.setData({
      compareList: list,
      showCompareBar: list.length > 0,
    });
  },

  // 移除对比项
  onRemoveCompare(e: WechatMiniprogram.TouchEvent) {
    const { index } = e.detail;
    const newList = [...this.data.compareList];
    newList.splice(index, 1);
    this.setData({
      compareList: newList,
      showCompareBar: newList.length > 0,
    });
    this.saveCompareList(newList);
  },

  // 清空对比
  onClearCompare() {
    this.setData({
      compareList: [],
      showCompareBar: false,
    });
    this.saveCompareList([]);
  },

  // 关闭对比栏
  onCloseCompareBar() {
    this.setData({ showCompareBar: false });
  },
});
