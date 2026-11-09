import { ProductDetail, ComparisonItem } from '../../api/product';
import { compareProducts } from '../../api/product';
import { formatAmountWithComma } from '../../utils/format';
import { getStorage, setStorage } from '../../utils/storage';

Page({
  data: {
    productIds: [] as string[],
    products: [] as ProductDetail[],
    comparison: [] as ComparisonItem[],
    loading: true,
    empty: false,
    error: '',
  },

  onLoad(options: Record<string, string>) {
    const { ids } = options;
    if (!ids) {
      // 尝试从storage获取
      const compareList = getStorage<Array<{ id: string }>>('compareList') || [];
      if (compareList.length < 2) {
        this.setData({
          loading: false,
          empty: true,
        });
        return;
      }
      const productIds = compareList.map((item) => item.id);
      this.setData({ productIds });
      this.loadCompareData(productIds);
    } else {
      const productIds = ids.split(',');
      this.setData({ productIds });
      this.loadCompareData(productIds);
    }
  },

  onShareAppMessage() {
    const { productIds } = this.data;
    return {
      title: '保险产品对比 - 天保星君',
      path: `/pages/compare/compare?ids=${productIds.join(',')}`,
    };
  },

  // 加载对比数据
  async loadCompareData(productIds: string[]) {
    this.setData({ loading: true, error: '' });

    try {
      const result = await compareProducts({ productIds });

      this.setData({
        products: result.products,
        comparison: result.comparison,
        loading: false,
        empty: false,
      });
    } catch (error) {
      console.error('加载对比数据失败:', error);
      // 如实反馈失败，不用演示对比数据顶替
      this.setData({
        products: [],
        comparison: [],
        loading: false,
        empty: false,
        error: '对比数据加载失败，请检查网络后重试',
      });
    }
  },

  // 重新加载
  onRetry() {
    this.loadCompareData(this.data.productIds);
  },

  // 格式化金额
  formatMoney(amount: number): string {
    return formatAmountWithComma(amount, 0);
  },

  // 移除对比产品
  onRemoveProduct(e: WechatMiniprogram.TouchEvent) {
    const { index } = e.currentTarget.dataset;
    const { products, productIds, comparison } = this.data;

    if (products.length <= 2) {
      wx.showToast({
        title: '至少保留2款产品',
        icon: 'none',
      });
      return;
    }

    const newProducts = [...products];
    const removedProduct = newProducts.splice(index, 1)[0];

    // 更新对比项
    const newComparison = comparison.map((item) => {
      const newValues = [...item.values];
      newValues.splice(index, 1);
      return {
        ...item,
        values: newValues,
        highlight: item.highlight === index ? undefined : item.highlight !== undefined && item.highlight > index ? item.highlight - 1 : item.highlight,
      };
    });

    const newProductIds = productIds.filter((id) => id !== removedProduct.id);

    // 更新storage
    const compareList = getStorage<Array<{ id: string; name: string; companyName: string }>>('compareList') || [];
    const newCompareList = compareList.filter((item) => item.id !== removedProduct.id);
    setStorage('compareList', newCompareList);

    this.setData({
      products: newProducts,
      productIds: newProductIds,
      comparison: newComparison,
    });
  },

  // 去产品列表添加更多
  onAddMore() {
    wx.switchTab({
      url: '/pages/product/list/list?compareMode=true',
    });
  },

  // 查看产品详情
  onViewDetail(e: WechatMiniprogram.TouchEvent) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/product/detail/detail?id=${id}`,
    });
  },
});
