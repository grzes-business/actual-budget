import React, { useState } from 'react';
import type { CSSProperties } from 'react';
import { Trans } from 'react-i18next';

import { AlignedText } from '@actual-app/components/aligned-text';
import { theme } from '@actual-app/components/theme';
import { css } from '@emotion/css';
import * as d from 'date-fns';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { FinancialText } from '#components/FinancialText';
import {
  chartStyle,
  useRechartsAnimation,
} from '#components/reports/chart-theme';
import { ChartTooltipLabel } from '#components/reports/ChartTooltipLabel';
import { Container } from '#components/reports/Container';
import { useFormat } from '#hooks/useFormat';
import type { FormatType } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';
import { usePrivacyMode } from '#hooks/usePrivacyMode';

const MAX_BAR_SIZE = 50;
const ANIMATION_DURATION = 1000; // in ms

type PayloadItem = {
  payload: {
    date: string;
    income: number;
    expenses: number;
    balance: number;
    transfers: number;
  };
};

type CustomTooltipProps = {
  active?: boolean;
  payload?: PayloadItem[];
  isConcise: boolean;
  format: (value: unknown, type?: FormatType) => string;
};

function CustomTooltip({
  active,
  payload,
  isConcise,
  format,
}: CustomTooltipProps) {
  const locale = useLocale();

  if (!active || !payload || !Array.isArray(payload) || !payload[0]) {
    return null;
  }

  const [{ payload: data }] = payload;

  return (
    <div
      className={css({
        pointerEvents: 'none',
        ...chartStyle.tooltip,
      })}
    >
      <div>
        <div style={{ marginBottom: 10 }}>
          <strong>
            {d.format(data.date, isConcise ? 'MMMM yyyy' : 'MMMM dd, yyyy', {
              locale,
            })}
          </strong>
        </div>
        <div style={{ lineHeight: 1.5 }}>
          <AlignedText
            left={
              <ChartTooltipLabel color={theme.reportsNumberPositive}>
                <Trans>Income:</Trans>
              </ChartTooltipLabel>
            }
            right={
              <FinancialText>{format(data.income, 'financial')}</FinancialText>
            }
          />
          <AlignedText
            left={
              <ChartTooltipLabel color={theme.reportsNumberNegative}>
                <Trans>Expenses:</Trans>
              </ChartTooltipLabel>
            }
            right={
              <FinancialText>
                {format(data.expenses, 'financial')}
              </FinancialText>
            }
          />
          <AlignedText
            left={<Trans>Change:</Trans>}
            right={
              <FinancialText as="strong">
                {format(data.income + data.expenses, 'financial')}
              </FinancialText>
            }
          />
          {data.transfers !== 0 && (
            <AlignedText
              left={<Trans>Transfers:</Trans>}
              right={
                <FinancialText>
                  {format(data.transfers, 'financial')}
                </FinancialText>
              }
            />
          )}
          <AlignedText
            left={
              <ChartTooltipLabel color={theme.pageTextLight}>
                <Trans>Balance:</Trans>
              </ChartTooltipLabel>
            }
            right={
              <FinancialText>{format(data.balance, 'financial')}</FinancialText>
            }
          />
        </div>
      </div>
    </div>
  );
}

type CashFlowGraphProps = {
  graphData: {
    expenses: { x: Date; y: number }[];
    income: { x: Date; y: number }[];
    balances: { x: Date; y: number }[];
    transfers: { x: Date; y: number }[];
  };
  isConcise: boolean;
  showBalance?: boolean;
  style?: CSSProperties;
};
export function CashFlowGraph({
  graphData,
  isConcise,
  showBalance = true,
  style,
}: CashFlowGraphProps) {
  const locale = useLocale();
  const privacyMode = usePrivacyMode();
  const [yAxisIsHovered, setYAxisIsHovered] = useState(false);
  const format = useFormat();
  const animationProps = useRechartsAnimation({
    animationDuration: ANIMATION_DURATION,
  });

  const data = graphData.expenses.map((row, idx) => ({
    date: row.x,
    expenses: row.y,
    income: graphData.income[idx].y,
    balance: graphData.balances[idx].y,
    transfers: graphData.transfers[idx].y,
  }));

  return (
    <Container style={style}>
      {(width, height) => (
        <ComposedChart
          responsive
          width={width}
          height={height}
          stackOffset="sign"
          data={data}
        >
          <CartesianGrid {...chartStyle.grid} vertical={false} />
          <XAxis
            {...chartStyle.axes}
            dataKey="date"
            tickFormatter={x => {
              return d.format(x, isConcise ? "MMM ''yy" : 'MMM d', {
                locale,
              });
            }}
            minTickGap={50}
          />
          <YAxis
            {...chartStyle.axes}
            tickCount={8}
            tickFormatter={value =>
              privacyMode && !yAxisIsHovered
                ? '...'
                : format(value, 'financial-no-decimals')
            }
            onMouseEnter={() => setYAxisIsHovered(true)}
            onMouseLeave={() => setYAxisIsHovered(false)}
          />
          <Tooltip
            cursor={chartStyle.cursor}
            labelFormatter={label => {
              if (typeof label !== 'string') {
                return label;
              }
              return d.format(label, isConcise ? "MMM ''yy" : 'MMM d', {
                locale,
              });
            }}
            content={<CustomTooltip isConcise={isConcise} format={format} />}
            isAnimationActive={false}
          />

          <ReferenceLine y={0} stroke={theme.pageTextLight} />
          <Bar
            dataKey="income"
            stackId="a"
            fill={theme.reportsNumberPositive}
            maxBarSize={MAX_BAR_SIZE}
            {...animationProps}
          />
          <Bar
            dataKey="expenses"
            stackId="a"
            fill={theme.reportsNumberNegative}
            maxBarSize={MAX_BAR_SIZE}
            {...animationProps}
          />
          <Line
            activeDot={chartStyle.activeDot}
            type="monotone"
            dataKey="balance"
            dot={false}
            hide={!showBalance}
            stroke={theme.pageTextLight}
            strokeWidth={2}
            {...animationProps}
          />
        </ComposedChart>
      )}
    </Container>
  );
}
