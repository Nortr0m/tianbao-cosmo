package com.insurance.api.compare.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * 产品对比数量上限配置。
 *
 * 对应 application.yml 中的 insurance.compare.*，是「可对比数量」在服务端的唯一来源。
 * 前端对应 program/insurance-web/src/config/membership.ts，小程序对应
 * program/insurance-mp/utils/permission.ts 的 MEMBER_LEVEL_CONFIG。
 *
 * 说明：这里的默认值只是兜底，实际以配置为准；调整口径时前后端三处需一起改。
 */
@Data
@Component
@ConfigurationProperties(prefix = "insurance.compare")
public class CompareLimitProperties {

    /** 免费用户（含未登录、会员已过期） */
    private int free = 2;

    /** VIP 会员 */
    private int vip = 5;

    /** SVIP 会员 */
    private int svip = 8;

    /**
     * 按会员等级取可对比数量。
     *
     * @param memberLevel 0=普通/未登录/已过期，1=VIP，2=SVIP（>=2 视为 SVIP）
     */
    public int limitOf(int memberLevel) {
        if (memberLevel >= 2) {
            return svip;
        }
        if (memberLevel >= 1) {
            return vip;
        }
        return free;
    }

    /**
     * 越界时的提示文案：说明当前等级上限，并给出可升级到的档位。
     */
    public String overflowMessage(int memberLevel) {
        int limit = limitOf(memberLevel);
        if (memberLevel >= 2) {
            return "SVIP会员最多对比" + limit + "款产品";
        }
        if (memberLevel >= 1) {
            return "VIP会员最多对比" + limit + "款产品，升级SVIP可对比" + svip + "款";
        }
        return "免费用户最多对比" + limit + "款产品，开通VIP可对比" + vip + "款";
    }
}
