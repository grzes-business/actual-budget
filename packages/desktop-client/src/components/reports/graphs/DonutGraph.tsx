// @ts-strict-ignore
import React, { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type {
  balanceTypeOpType,
  DataEntity,
  GroupedEntity,
  IntervalEntity,
  LegendEntity,
  RuleConditionEntity,
} from '@actual-app/core/types/models';
import { Pie, PieChart, Sector } from 'recharts';
import type { PieSectorDataItem, PieSectorShapeProps } from 'recharts';

import { FinancialText } from '#components/FinancialText';
import { PrivacyFilter } from '#components/PrivacyFilter';
import {
  getColorScale,
  useRechartsAnimation,
} from '#components/reports/chart-theme';
import { Container } from '#components/reports/Container';
import { useAccounts } from '#hooks/useAccounts';
import { useCategories } from '#hooks/useCategories';
import { useFormat } from '#hooks/useFormat';
import { useNavigate } from '#hooks/useNavigate';
import { isTouchDevice } from '#util/isTouchDevice';

import { adjustTextSize } from './adjustTextSize';
import { renderCustomLabel } from './renderCustomLabel';
import { showActivity } from './showActivity';

const RADIAN = Math.PI / 180;

type ClickablePieItem = PieSectorDataItem &
  Partial<Pick<GroupedEntity, 'id' | 'uncategorizedId' | 'bucketTagNames'>> &
  Partial<Pick<IntervalEntity, 'intervalStartDate' | 'intervalEndDate'>>;

// ---------------------------------------------------------------------------
// Dimension helpers
// ---------------------------------------------------------------------------

type DonutDimensions = {
  chartInnerRadius: number;
  chartMidRadius: number;
  chartOuterRadius: number;
  compact: boolean;
};

const getDonutDimensions = (
  width: number,
  height: number,
  twoRings: boolean,
): DonutDimensions => {
  const minDim = Math.min(width, height);
  const compact = height <= 300 || width <= 300;
  return {
    chartInnerRadius: minDim * (twoRings && compact ? 0.16 : 0.2),
    chartMidRadius: minDim * (compact ? 0.27 : 0.31),
    chartOuterRadius: minDim * (compact ? 0.36 : 0.42),
    compact,
  };
};

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

const buildColorMap = (
  groupedData: GroupedEntity[],
  legend: LegendEntity[],
): Map<string, string> => {
  const scale = getColorScale('qualitative');
  const legendById = new Map(
    legend.filter(l => l.id != null).map(l => [l.id, l.color]),
  );

  return groupedData.reduce((acc, group, index) => {
    if (!group.id) return acc;

    const groupColor = legendById.get(group.id) ?? scale[index % scale.length];

    acc.set(group.id, groupColor);

    const cats = group.categories ?? [];
    cats.forEach((cat, i) => {
      if (!cat.id) return;
      const shade = 15 + (i / cats.length) * 50;
      acc.set(
        cat.id,
        `color-mix(in srgb, ${groupColor}, ${theme.cardBackground} ${shade}%)`,
      );
    });

    return acc;
  }, new Map<string, string>());
};

// ---------------------------------------------------------------------------
// Active shapes
// ---------------------------------------------------------------------------

type ActiveShapeProps = {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  fill: string;
  payload: { name?: string; date?: string };
  percent: number;
  value: number;
  expandInward: boolean;
  chartInnerRadius: number;
  chartMidRadius: number;
  chartOuterRadius: number;
};

const ActiveShapeMobile = ({
  cx,
  cy,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  fill,
  payload,
  percent,
  value,
  expandInward,
  chartInnerRadius,
  chartOuterRadius,
}: ActiveShapeProps) => {
  const format = useFormat();
  // Fix 2: guard against undefined payload.name and payload.date
  const yAxis = payload.name ?? payload.date ?? '';

  const expansionInner = expandInward ? chartInnerRadius - 4 : outerRadius + 2;
  const expansionOuter = expandInward ? chartInnerRadius - 2 : outerRadius + 4;
  const ey = cy + chartOuterRadius * Math.sin(-RADIAN * 240) - 5;

  return (
    <g>
      <text
        x={cx}
        y={cy + chartOuterRadius * Math.sin(-RADIAN * 270) + 17}
        textAnchor="middle"
        fill={fill}
      >
        {yAxis}
      </text>
      <PrivacyFilter>
        <FinancialText
          as="text"
          x={cx + chartOuterRadius * Math.cos(-RADIAN * 240) - 30}
          y={ey}
          textAnchor="end"
          fill={fill}
        >
          {format(value, 'financial')}
        </FinancialText>
        <text
          x={cx + chartOuterRadius * Math.cos(-RADIAN * 330) + 10}
          y={ey}
          textAnchor="start"
          fill={theme.pageTextLight}
        >
          {`${(percent * 100).toFixed(2)}%`}
        </text>
      </PrivacyFilter>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={expansionInner}
        outerRadius={expansionOuter}
        fill={fill}
      />
    </g>
  );
};

const ActiveShapeDesktop = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  fill,
  payload,
  percent,
  value,
  expandInward,
  chartInnerRadius,
}: ActiveShapeProps) => {
  const format = useFormat();
  // Fix 2: guard against undefined payload.name  and payload.date
  const yAxis = payload.name ?? payload.date ?? '';
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);

  const expansionInner = expandInward ? chartInnerRadius - 10 : outerRadius + 6;
  const expansionOuter = expandInward ? chartInnerRadius - 6 : outerRadius + 10;

  const lineStart = expandInward
    ? chartInnerRadius - 20
    : chartInnerRadius - 10;
  const lineMid = chartInnerRadius * 0.7;
  const sx = cx + lineStart * cos;
  const sy = cy + lineStart * sin;
  const mx = cx + lineMid * cos;
  const my = cy + lineMid * sin;
  const ex = cx + (cos >= 0 ? 1 : -1) * yAxis.length * 4;
  const ey = cy + 8;
  const textAnchor = cos <= 0 ? 'start' : 'end';
  const labelX = ex + (cos <= 0 ? 1 : -1) * 16;

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={expansionInner}
        outerRadius={expansionOuter}
        fill={fill}
      />
      <path
        d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`}
        stroke={fill}
        fill="none"
      />
      <circle cx={ex} cy={ey} r={3} fill={fill} stroke="none" />
      <text x={labelX} y={ey} textAnchor={textAnchor} fill={fill}>
        {yAxis}
      </text>
      <PrivacyFilter>
        <FinancialText
          as="text"
          x={labelX}
          y={ey}
          dy={18}
          textAnchor={textAnchor}
          fill={fill}
        >
          {format(value, 'financial')}
        </FinancialText>
        <text
          x={labelX}
          y={ey}
          dy={36}
          textAnchor={textAnchor}
          fill={theme.pageTextLight}
        >
          {`(${(percent * 100).toFixed(2)}%)`}
        </text>
      </PrivacyFilter>
    </g>
  );
};

function CenteredActiveShape({
  shape,
  fill,
  name,
  centerRadius,
  expandInward,
}: {
  shape: PieSectorShapeProps;
  fill: string;
  name: string;
  centerRadius: number;
  expandInward: boolean;
}) {
  const format = useFormat();
  const { cx, cy, innerRadius, outerRadius, percent = 0, value } = shape;
  const radius = expandInward ? centerRadius - 3 : centerRadius;
  const labelWidth = radius * 1.8;
  const labelHeight = Math.min(52, radius * 1.6);
  const amount = format(value, 'financial');
  const amountSize = Math.min(
    16,
    labelHeight * 0.34,
    labelWidth / (amount.length * 0.62),
  );

  return (
    <g>
      <Sector
        {...shape}
        fill={fill}
        innerRadius={expandInward ? innerRadius - 3 : innerRadius}
        outerRadius={expandInward ? outerRadius : outerRadius + 3}
      />
      <foreignObject
        x={cx - labelWidth / 2}
        y={cy - labelHeight / 2}
        width={labelWidth}
        height={labelHeight}
        pointerEvents="none"
      >
        <View
          style={{
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1.2,
          }}
        >
          <span
            style={{
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              color: fill,
              fontSize: Math.min(12, labelHeight * 0.26),
            }}
          >
            {name}
          </span>
          <PrivacyFilter>
            <FinancialText
              style={{ color: theme.pageText, fontSize: amountSize }}
            >
              {amount}
            </FinancialText>
          </PrivacyFilter>
          <PrivacyFilter>
            <FinancialText
              style={{
                color: theme.pageTextLight,
                fontSize: Math.min(12, labelHeight * 0.26),
              }}
            >
              {`${(percent * 100).toFixed(1)}%`}
            </FinancialText>
          </PrivacyFilter>
        </View>
      </foreignObject>
    </g>
  );
}

function getLargestSliceIndex<T>(items: T[], getValue: (item: T) => number) {
  let largestValue = -Infinity;
  let largestIndex = 0;
  items.forEach((item, index) => {
    const value = getValue(item);
    if (value > largestValue) {
      largestValue = value;
      largestIndex = index;
    }
  });
  return largestIndex;
}

// ---------------------------------------------------------------------------
// Custom label
// ---------------------------------------------------------------------------

const customLabel = props => {
  const radius =
    props.innerRadius + (props.outerRadius - props.innerRadius) * 0.5;
  const size = props.cx > props.cy ? props.cy : props.cx;
  const calcX = props.cx + radius * Math.cos(-props.midAngle * RADIAN);
  const calcY = props.cy + radius * Math.sin(-props.midAngle * RADIAN);
  const textAnchor = calcX > props.cx ? 'start' : 'end';
  const display = props.value !== 0 && `${(props.percent * 100).toFixed(0)}%`;
  const textSize = adjustTextSize({ sized: size, type: 'donut' });
  const showLabel = props.percent;
  const showLabelThreshold = 0.05;
  const fill = theme.reportsInnerLabel;
  return renderCustomLabel(
    calcX,
    calcY,
    textAnchor,
    display,
    textSize,
    showLabel,
    showLabelThreshold,
    fill,
  );
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type DonutGraphProps = {
  style?: CSSProperties;
  data: DataEntity;
  filters: RuleConditionEntity[];
  groupBy: string;
  balanceTypeOp: balanceTypeOpType;
  viewLabels: boolean;
  showHiddenCategories?: boolean;
  showOffBudget?: boolean;
  showTooltip?: boolean;
};

export function DonutGraph({
  style,
  data,
  filters,
  groupBy,
  balanceTypeOp,
  viewLabels,
  showHiddenCategories,
  showOffBudget,
  showTooltip = true,
}: DonutGraphProps) {
  const animationProps = useRechartsAnimation({ animationDuration: 500 });
  const { isNarrowWidth } = useResponsive();

  const yAxis = groupBy === 'Interval' ? 'date' : 'name';
  const splitData = groupBy === 'Interval' ? 'intervalData' : 'data';

  const navigate = useNavigate();
  const { data: categories = { grouped: [], list: [] } } = useCategories();
  const { data: accounts = [] } = useAccounts();
  const [pointer, setPointer] = useState('');

  const getVal = (obj: GroupedEntity | IntervalEntity) => {
    if (['totalDebts', 'netDebts'].includes(balanceTypeOp)) {
      return -1 * obj[balanceTypeOp];
    }
    return obj[balanceTypeOp];
  };

  const [hoveredIndex, setActiveIndex] = useState<number | null>(null);
  const [hoveredGroupIndex, setActiveGroupIndex] = useState<number | null>(
    null,
  );
  const [hoveredCategoryIndex, setActiveCategoryIndex] = useState<
    number | null
  >(null);
  const [activeRing, setActiveRing] = useState<'group' | 'category'>(
    'category',
  );

  const isCategoryGroup =
    groupBy === 'CategoryGroup' && !!data.groupedData?.length;

  const { adjustedGroupData, flatCategories } = useMemo(() => {
    if (!isCategoryGroup || !data.groupedData) {
      return { adjustedGroupData: [], flatCategories: [] };
    }

    const adjustedGroups = data.groupedData
      .map(group => {
        const visibleCats = group.categories ?? [];
        return {
          ...group,
          totalAssets: visibleCats.reduce((sum, c) => sum + c.totalAssets, 0),
          totalDebts: visibleCats.reduce((sum, c) => sum + c.totalDebts, 0),
          totalTotals: visibleCats.reduce((sum, c) => sum + c.totalTotals, 0),
          netAssets: visibleCats.reduce((sum, c) => sum + c.netAssets, 0),
          netDebts: visibleCats.reduce((sum, c) => sum + c.netDebts, 0),
        };
      })
      .filter(group =>
        ['totalDebts', 'netDebts'].includes(balanceTypeOp)
          ? -1 * group[balanceTypeOp] !== 0
          : group[balanceTypeOp] !== 0,
      );

    return {
      adjustedGroupData: adjustedGroups,
      flatCategories: data.groupedData.flatMap(g => g.categories ?? []),
    };
  }, [isCategoryGroup, data.groupedData, balanceTypeOp]);

  const colorMap = useMemo(
    () =>
      isCategoryGroup
        ? buildColorMap(data.groupedData ?? [], data.legend ?? [])
        : new Map<string, string>(),
    [isCategoryGroup, data.groupedData, data.legend],
  );

  const slices = data[splitData] ?? [];
  const scale = getColorScale('qualitative');
  const useFirstSlice = isNarrowWidth || isTouchDevice();
  const activeIndex =
    hoveredIndex ?? (useFirstSlice ? 0 : getLargestSliceIndex(slices, getVal));
  const activeGroupIndex =
    hoveredGroupIndex ??
    (useFirstSlice ? 0 : getLargestSliceIndex(adjustedGroupData, getVal));
  const activeCategoryIndex =
    hoveredCategoryIndex ??
    (useFirstSlice ? 0 : getLargestSliceIndex(flatCategories, getVal));

  return (
    <Container style={style}>
      {(width, height) => {
        const {
          chartInnerRadius: originalInnerRadius,
          chartMidRadius,
          chartOuterRadius,
          compact,
        } = getDonutDimensions(width, height, isCategoryGroup);
        const chartInnerRadius =
          isNarrowWidth || isCategoryGroup
            ? originalInnerRadius
            : Math.min(width, height) * 0.3;

        const showActiveShape = width >= 220 && height >= 130;
        const renderShape = (
          shape: PieSectorShapeProps,
          fill: string,
          isActive: boolean,
          expandInward: boolean,
        ) => {
          if (!isActive || !showActiveShape) {
            return <Sector {...shape} fill={fill} />;
          }
          if (!isNarrowWidth) {
            return (
              <CenteredActiveShape
                shape={shape}
                fill={fill}
                name={String(shape.name ?? '')}
                centerRadius={chartInnerRadius}
                expandInward={expandInward}
              />
            );
          }
          const ActiveShape = compact ? ActiveShapeMobile : ActiveShapeDesktop;
          return (
            <ActiveShape
              {...(shape as unknown as ActiveShapeProps)}
              fill={fill}
              expandInward={expandInward || (compact && !isCategoryGroup)}
              chartInnerRadius={chartInnerRadius}
              chartMidRadius={chartMidRadius}
              chartOuterRadius={chartOuterRadius}
            />
          );
        };

        // ---------------------------------------------------------------
        // Two-ring concentric donut (CategoryGroup mode)
        // ---------------------------------------------------------------
        if (isCategoryGroup) {
          return (
            data.groupedData && (
              <div>
                {!compact && <div style={{ marginTop: '15px' }} />}
                <PieChart
                  responsive
                  width={width}
                  height={height}
                  style={{ cursor: pointer }}
                >
                  {/* Inner ring — Category Groups */}
                  <Pie
                    dataKey={val => getVal(val)}
                    nameKey="name"
                    {...animationProps}
                    animationBegin={100}
                    data={adjustedGroupData}
                    stroke={theme.cardBackground}
                    innerRadius={chartInnerRadius}
                    outerRadius={chartMidRadius}
                    startAngle={90}
                    endAngle={-270}
                    shape={(props: PieSectorShapeProps) => {
                      const { index } = props;
                      const item = adjustedGroupData[index];
                      const fill =
                        colorMap.get(item?.id ?? item?.name ?? '') ??
                        scale[index % scale.length];
                      const isActive =
                        activeRing === 'group' && index === activeGroupIndex;
                      return renderShape(props, fill, isActive, true);
                    }}
                    onMouseLeave={() => setPointer('')}
                    onMouseEnter={(_, index) => {
                      if (!isTouchDevice()) {
                        setActiveGroupIndex(index);
                        setActiveRing('group');
                      }
                    }}
                    onClick={(item: ClickablePieItem, index) => {
                      if (isTouchDevice()) {
                        setActiveGroupIndex(index);
                        setActiveRing('group');
                      }
                      if (
                        (!isTouchDevice() || activeGroupIndex === index) &&
                        ((compact && showTooltip) || !compact)
                      ) {
                        showActivity({
                          navigate,
                          categories,
                          accounts,
                          balanceTypeOp,
                          filters,
                          showHiddenCategories,
                          showOffBudget,
                          type: 'totals',
                          startDate: data.startDate,
                          endDate: data.endDate,
                          field: 'group',
                          id: item.id,
                          uncategorizedId: item.uncategorizedId,
                        });
                      }
                    }}
                  />

                  {/* Outer ring — Categories */}
                  <Pie
                    dataKey={val => getVal(val)}
                    nameKey="name"
                    {...animationProps}
                    animationBegin={100}
                    data={flatCategories}
                    stroke={theme.cardBackground}
                    innerRadius={chartMidRadius}
                    outerRadius={chartOuterRadius}
                    startAngle={90}
                    endAngle={-270}
                    labelLine={false}
                    label={e =>
                      viewLabels && !compact ? customLabel(e) : null
                    }
                    shape={(props: PieSectorShapeProps) => {
                      const { index } = props;
                      const item = flatCategories[index];
                      const fill =
                        colorMap.get(item?.id ?? item?.name ?? '') ??
                        scale[index % scale.length];
                      const isActive =
                        activeRing === 'category' &&
                        index === activeCategoryIndex;
                      return renderShape(props, fill, isActive, false);
                    }}
                    onMouseLeave={() => setPointer('')}
                    onMouseEnter={(_, index) => {
                      if (!isTouchDevice()) {
                        setActiveCategoryIndex(index);
                        setActiveRing('category');
                        setPointer('pointer');
                      }
                    }}
                    onClick={(item: ClickablePieItem, index) => {
                      if (isTouchDevice()) {
                        setActiveCategoryIndex(index);
                        setActiveRing('category');
                      }
                      if (
                        (!isTouchDevice() || activeCategoryIndex === index) &&
                        ((compact && showTooltip) || !compact)
                      ) {
                        showActivity({
                          navigate,
                          categories,
                          accounts,
                          balanceTypeOp,
                          filters,
                          showHiddenCategories,
                          showOffBudget,
                          type: 'totals',
                          startDate: data.startDate,
                          endDate: data.endDate,
                          field: 'category',
                          id: item.id,
                          uncategorizedId: item.uncategorizedId,
                        });
                      }
                    }}
                  />
                </PieChart>
              </div>
            )
          );
        }

        // ---------------------------------------------------------------
        // Single-ring donut (all other groupBy modes)
        // ---------------------------------------------------------------
        return (
          data[splitData] && (
            <div>
              {!compact && <div style={{ marginTop: '15px' }} />}
              <PieChart
                responsive
                width={width}
                height={height}
                style={{ cursor: pointer }}
              >
                <Pie
                  dataKey={val => getVal(val)}
                  nameKey={yAxis}
                  {...animationProps}
                  animationBegin={100}
                  data={slices.map(item => ({ ...item }))}
                  stroke={theme.cardBackground}
                  innerRadius={chartInnerRadius}
                  labelLine={false}
                  label={e =>
                    viewLabels && !compact ? customLabel(e) : <div />
                  }
                  startAngle={90}
                  endAngle={-270}
                  shape={(props: PieSectorShapeProps) => {
                    const { index } = props;
                    const fill =
                      data.legend?.[index]?.color ??
                      scale[index % scale.length];
                    return renderShape(
                      props,
                      fill,
                      index === activeIndex,
                      false,
                    );
                  }}
                  onMouseLeave={() => setPointer('')}
                  onMouseEnter={(_, index) => {
                    if (!isTouchDevice()) {
                      setActiveIndex(index);
                      setPointer('pointer');
                    }
                  }}
                  onClick={(item: ClickablePieItem, index) => {
                    if (isTouchDevice()) {
                      setActiveIndex(index);
                    }
                    if (
                      (!isTouchDevice() || activeIndex === index) &&
                      ((compact && showTooltip) || !compact)
                    ) {
                      // Interval slices drill down by their own date range instead of a field
                      const drilldown =
                        groupBy === 'Interval'
                          ? {
                              startDate:
                                item.intervalStartDate ?? data.startDate,
                              endDate: item.intervalEndDate ?? data.endDate,
                            }
                          : {
                              startDate: data.startDate,
                              endDate: data.endDate,
                              field: groupBy.toLowerCase(),
                              id: item.id,
                              uncategorizedId: item.uncategorizedId,
                            };

                      showActivity({
                        navigate,
                        categories,
                        accounts,
                        balanceTypeOp,
                        filters,
                        showHiddenCategories,
                        showOffBudget,
                        type: 'totals',
                        ...drilldown,
                        bucketTagNames: item.bucketTagNames,
                        scopeTagNames: data.scopeTagNames,
                      });
                    }
                  }}
                />
              </PieChart>
            </div>
          )
        );
      }}
    </Container>
  );
}
