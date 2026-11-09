import { Product } from '../../api/product';
import { getHotProducts, getNewProducts } from '../../api/product';

// 首页数据接口
interface IndexData {
  banners: Banner[];
  categories: Category[];
  hotProducts: Product[];
  newProducts: Product[];
  loading: boolean;
  error: string;
}

// Banner接口
interface Banner {
  id: string;
  image: string;
  title: string;
  url: string;
}

// 分类接口
interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  path: string;
}

Page({
  data: {
    banners: [] as Banner[],
    categories: [] as Category[],
    hotProducts: [] as Product[],
    newProducts: [] as Product[],
    loading: true,
    error: '',
  } as IndexData,

  onLoad() {
    this.loadData();
  },

  onPullDownRefresh() {
    this.loadData().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  onShareAppMessage() {
    return {
      title: '天保星君 - 专业保险对比平台',
      path: '/pages/index/index',
    };
  },

  // 加载数据
  async loadData() {
    this.setData({ loading: true, error: '' });

    try {
      // Banner与分类为客户端展示配置，不是统计结果
      const banners: Banner[] = [
        {
          id: '1',
          image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800',
          title: '专业保险对比平台',
          url: '',
        },
        {
          id: '2',
          image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=800',
          title: '精选优质保险产品',
          url: '',
        },
        {
          id: '3',
          image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800',
          title: '一键生成保险卡片',
          url: '',
        },
      ];

      // 险种分类
      const categories: Category[] = [
        {
          id: 'critical_illness',
          name: '重疾险',
          icon: 'shield-o',
          color: '#E53E3E',
          path: '/pages/product/list/list?type=critical_illness',
        },
        {
          id: 'whole_life',
          name: '增额寿',
          icon: 'gem-o',
          color: '#2B6CB0',
          path: '/pages/product/list/list?type=whole_life',
        },
        {
          id: 'annuity',
          name: '年金险',
          icon: 'gold-coin-o',
          color: '#38A169',
          path: '/pages/product/list/list?type=annuity',
        },
        {
          id: 'compare',
          name: '产品对比',
          icon: 'exchange',
          color: '#D69E2E',
          path: '/pages/product/list/list?compareMode=true',
        },
        {
          id: 'card',
          name: '生成卡片',
          icon: 'photo-o',
          color: '#805AD5',
          path: '/pages/card/generate/generate',
        },
        {
          id: 'vip',
          name: 'VIP特权',
          icon: 'vip-card-o',
          color: '#DD6B20',
          path: '/pages/user/user',
        },
      ];

      // 热门与新品均取真实接口；接口失败时保持为空，不用演示产品顶替
      const [hotResult, newResult] = await Promise.allSettled([
        getHotProducts(4),
        getNewProducts(4),
      ]);
      const hotProducts = hotResult.status === 'fulfilled' ? hotResult.value : [];
      const newProducts = newResult.status === 'fulfilled' ? newResult.value : [];
      const failed = hotResult.status === 'rejected' || newResult.status === 'rejected';

      this.setData({
        banners,
        categories,
        hotProducts,
        newProducts,
        loading: false,
        error: failed ? '部分产品加载失败，请下拉刷新重试' : '',
      });
    } catch (error) {
      console.error('加载首页数据失败:', error);
      this.setData({
        loading: false,
        error: '首页数据加载失败，请下拉刷新重试',
      });
    }
  },

  // Banner点击
  onBannerTap(e: WechatMiniprogram.TouchEvent) {
    const { item } = e.currentTarget.dataset;
    if (item.url) {
      wx.navigateTo({
        url: item.url,
      });
    }
  },

  // 分类点击
  onCategoryTap(e: WechatMiniprogram.TouchEvent) {
    const { item } = e.currentTarget.dataset;
    if (item.path) {
      if (item.path.startsWith('/pages/user')) {
        wx.switchTab({ url: item.path });
      } else {
        wx.navigateTo({ url: item.path });
      }
    }
  },

  // 查看更多热门产品
  onViewMoreHot() {
    wx.switchTab({
      url: '/pages/product/list/list',
    });
  },

  // 查看更多新品
  onViewMoreNew() {
    wx.switchTab({
      url: '/pages/product/list/list',
    });
  },
});
