import React, { useLayoutEffect, useRef, useState } from 'react';
import type {
  BoxLabelConfig,
  BoxLabelItem,
  BoxPageGeometry,
} from '../utils/boxLabels';

interface BoxLabelCardProps {
  config: BoxLabelConfig;
  item: BoxLabelItem;
  geometry: BoxPageGeometry;
}

export const BoxLabelCard: React.FC<BoxLabelCardProps> = ({
  config,
  item,
  geometry,
}) => {
  const orgName = config.organizationName.trim();
  const location = config.location.trim();
  const contact = config.contactNumber.trim();
  const additional = config.additionalLine.trim();

  const isCompact = geometry.labelHeightMm < 42;
  const verticalPadMm = isCompact
    ? Math.max(0.8, Math.min(2.2, geometry.labelHeightMm * 0.045))
    : Math.min(5, Math.max(2, geometry.labelHeightMm * 0.08));
  const horizontalPadMm = Math.min(10, Math.max(3.5, geometry.labelWidthMm * 0.03));
  const lineGapMm = isCompact
    ? Math.max(0.3, Math.min(1.0, geometry.labelHeightMm * 0.014))
    : Math.min(2.2, Math.max(0.8, geometry.labelHeightMm * 0.025));

  const cardRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [contentFitScale, setContentFitScale] = useState<number>(1);

  useLayoutEffect(() => {
    const card = cardRef.current;
    const inner = innerRef.current;
    if (!card || !inner) return;

    const cs = getComputedStyle(card);
    const padTop = parseFloat(cs.paddingTop) || 0;
    const padBottom = parseFloat(cs.paddingBottom) || 0;
    const availableHeight = Math.max(12, card.clientHeight - padTop - padBottom);
    const neededHeight = inner.scrollHeight;

    if (neededHeight > availableHeight + 0.5 && neededHeight > 0) {
      const nextScale = Math.max(0.45, (availableHeight / neededHeight) * 0.97);
      setContentFitScale((prev) =>
        Math.abs(prev - nextScale) > 0.01 ? nextScale : prev
      );
    } else {
      setContentFitScale((prev) => (prev !== 1 ? 1 : prev));
    }
  }, [
    orgName,
    location,
    contact,
    additional,
    item.formattedBoxNumber,
    geometry.labelWidthMm,
    geometry.labelHeightMm,
    config.fontSizes.organizationName,
    config.fontSizes.location,
    config.fontSizes.contactNumber,
    config.fontSizes.boxNumber,
    config.fontSizes.additionalLine,
  ]);

  return (
    <div
      ref={cardRef}
      data-testid={`box-label-card-${item.index + 1}`}
      style={{
        width: `${geometry.labelWidthMm}mm`,
        height: `${geometry.labelHeightMm}mm`,
        padding: `${verticalPadMm}mm ${horizontalPadMm}mm`,
        backgroundColor: '#FFFFFF',
        color: '#000000',
        border: '2px solid #000000',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        overflow: 'hidden',
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
      }}
      className="font-label-sans select-none"
    >
      <div
        ref={innerRef}
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: `${lineGapMm}mm`,
          transform:
            contentFitScale < 1 ? `scale(${contentFitScale})` : undefined,
          transformOrigin: 'center center',
        }}
      >
        {orgName && (
          <div
            data-testid="box-label-org-name"
            style={{
              fontSize: `${config.fontSizes.organizationName}pt`,
              fontWeight: 800,
              lineHeight: isCompact ? 1.08 : 1.15,
              color: '#000000',
              maxWidth: '100%',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
            }}
          >
            {orgName}
          </div>
        )}

        {location && (
          <div
            data-testid="box-label-location"
            style={{
              fontSize: `${config.fontSizes.location}pt`,
              fontWeight: 500,
              lineHeight: isCompact ? 1.1 : 1.2,
              color: '#000000',
              maxWidth: '100%',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
            }}
          >
            {location}
          </div>
        )}

        {contact && (
          <div
            data-testid="box-label-contact"
            style={{
              fontSize: `${config.fontSizes.contactNumber}pt`,
              fontWeight: 500,
              lineHeight: isCompact ? 1.1 : 1.2,
              color: '#000000',
              maxWidth: '100%',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
            }}
          >
            Contact: {contact}
          </div>
        )}

        {additional && (
          <div
            data-testid="box-label-additional"
            style={{
              fontSize: `${config.fontSizes.additionalLine}pt`,
              fontWeight: 500,
              lineHeight: isCompact ? 1.1 : 1.2,
              color: '#000000',
              maxWidth: '100%',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
            }}
          >
            {additional}
          </div>
        )}

        <div
          data-testid="box-label-number"
          style={{
            fontSize: `${config.fontSizes.boxNumber}pt`,
            fontWeight: 800,
            lineHeight: isCompact ? 1.08 : 1.15,
            color: '#000000',
            marginTop: isCompact
              ? '0.3mm'
              : `${Math.min(2.5, Math.max(0.6, geometry.labelHeightMm * 0.025))}mm`,
            maxWidth: '100%',
            overflowWrap: 'anywhere',
            wordBreak: 'break-word',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {item.formattedBoxNumber}
        </div>
      </div>
    </div>
  );
};
