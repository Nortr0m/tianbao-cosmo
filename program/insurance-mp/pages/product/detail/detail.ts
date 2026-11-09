import { ProductDetail, BenefitDemo } from '../../../api/product';
import { getProductDetail } from '../../../api/product';
import { getStorage, setStorage } from '../../../utils/storage';
import { formatAmountWithComma } from '../../../utils/format';

// Tab类型
type DetailTab = 'responsibility' | 'benefit' | 'company';

Page({
  data: {
    productId: '',
    product: null as ProductDetail | null,
    activeTab: 'responsibility' as DetailTab,
    loading: true,
    error: '',
    isInCompare: false,
    formattedPrice: '',
    formattedCoverage: '',
    // 利益演示表格数据
    benefitYears: [1, 5, 10, 20, 30, 40] as number[],
    benefitData: [] as BenefitDemo[],
  },

  onLoad(options: Record<string, string>) {
    const { id } = options;
    if (!id) {
      wx.showToast({
        title: '产品ID不能为空',
        icon: 'none',
      });
      wx.navigateBack();
      return;
    }

    this.setData({ productId: id });
    this.loadProductDetail(id);
    this.checkCompareStatus(id);
  },

  onShareAppMessage() {
    const { product } = this.data;
    return {
      title: product ? `${product.name} - 天保星君` : '天保星君 - 专业保险对比平台',
      path: `/pages/product/detail/detail?id=${this.data.productId}`,
    };
  },

  // 加载产品详情
  async loadProductDetail(id: string) {
    this.setData({ loading: true, error: '' });

    try {
      const product = await getProductDetail(id);

      this.setData({
        product,
        loading: false,
        formattedPrice: formatAmountWithComma(product.price),
        formattedCoverage: formatAmountWithComma(product.coverage, 0),
        // 没有利益演示数据时如实显示"暂无"，不使用虚构演示表
        benefitData: product.benefitDemo || [],
      });

      // 设置导航栏标题
      wx.setNavigationBarTitle({
        title: product.name,
      });
    } catch (error) {
      console.error('加载产品详情失败:', error);
      this.setData({
        loading: false,
        error: '产品详情加载失败，请检查网络后重试',
      });
    }
  },

  // 重新加载
  onRetry() {
    this.loadProductDetail(this.data.productId);
  },

  // 检查对比状态
  checkCompareStatus(productId: string) {
    const compareList = getStorage<Array<{ id: string }>>('compareList') || [];
    this.setData({
      isInCompare: compareList.some((item) => item.id === productId),
    });
  },

  // Tab切换
  onTabChange(e: WechatMiniprogram.TouchEvent) {
    const { name } = e.detail;
    this.setData({ activeTab: name as DetailTab });
  },

  // 切换对比状态
  onToggleCompare() {
    const { productId, isInCompare, product } = this.data;
    if (!product) return;

    const compareList = getStorage<Array<{ id: string; name: string; companyName: string; logo?: string }>>('compareList') || [];

    if (isInCompare) {
      // 移除对比
      const newList = compareList.filter((item) => item.id !== productId);
      setStorage('compareList', newList);
      this.setData({ isInCompare: false });
      wx.showToast({
        title: '已移除对比',
        icon: 'success',
      });
    } else {
      // 添加对比
      if (compareList.length >= 3) {
        wx.showToast({
          title: '最多对比3款产品',
          icon: 'none',
        });
        return;
      }

      const newList = [
        ...compareList,
        {
          id: productId,
          name: product.name,
          companyName: product.companyName,
          logo: product.companyLogo,
        },
      ];
      setStorage('compareList', newList);
      this.setData({ isInCompare: true });
      wx.showToast({
        title: '已加入对比',
        icon: 'success',
      });
    }
  },

  // 生成卡片
  onGenerateCard() {
    const { productId } = this.data;
    wx.navigateTo({
      url: `/pages/card/generate/generate?productId=${productId}`,
    });
  },

  // 格式化金额
  formatMoney(amount: number): string {
    return formatAmountWithComma(amount, 0);
  },
});
