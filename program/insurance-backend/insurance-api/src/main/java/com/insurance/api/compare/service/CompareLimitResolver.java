package com.insurance.api.compare.service;

import com.insurance.api.compare.config.CompareLimitProperties;
import com.insurance.api.entity.UserInfo;
import com.insurance.api.mapper.UserInfoMapper;
import com.insurance.common.exception.BusinessException;
import com.insurance.common.utils.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 产品对比的服务端校验。
 *
 * 背景：/api/v1/compare/** 是 permitAll（游客可对比），所以不能只靠 Spring Security 的角色，
 * 需要按「当前登录用户的实际会员等级」判定；未登录或会员已过期一律按免费档。
 *
 * 等级来源以数据库 user_info 为准（含 member_expire_time），不直接信任 JWT 里的 memberLevel 声明，
 * 避免会员过期后旧 token 仍按高等级放行。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CompareLimitResolver {

    private final UserInfoMapper userInfoMapper;
    private final CompareLimitProperties compareLimitProperties;

    /**
     * 解析当前请求用户的有效会员等级。
     *
     * @return 0=免费（未登录/不存在/已过期/普通），1=VIP，2=SVIP
     */
    public int resolveCurrentMemberLevel() {
        Long userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            return 0;
        }
        UserInfo user = userInfoMapper.selectById(userId);
        if (user == null) {
            return 0;
        }
        Integer memberLevel = user.getMemberLevel();
        if (memberLevel == null || memberLevel <= 0) {
            return 0;
        }
        LocalDateTime expireTime = user.getMemberExpireTime();
        if (expireTime == null || !expireTime.isAfter(LocalDateTime.now())) {
            return 0;
        }
        return Math.min(memberLevel, 2);
    }

    /**
     * 校验本次提交的产品数量是否超出当前会员等级上限。
     *
     * @param productIds 待对比的产品ID列表
     * @throws BusinessException 超出上限时抛出，提示文案包含当前等级与上限
     */
    public void validateCompareSize(List<Long> productIds) {
        if (productIds == null || productIds.isEmpty()) {
            return;
        }
        int memberLevel = resolveCurrentMemberLevel();
        int limit = compareLimitProperties.limitOf(memberLevel);
        if (productIds.size() > limit) {
            log.info("对比数量超限: userIdLevel={}, limit={}, actual={}",
                    memberLevel, limit, productIds.size());
            throw new BusinessException(compareLimitProperties.overflowMessage(memberLevel));
        }
    }
}
