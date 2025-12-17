import { List, RowComponentProps } from 'react-window';
import { useRef, useEffect, useState, ReactNode, memo, CSSProperties, ReactElement } from 'react';

interface VirtualizedListProps<T> {
  items: T[];
  itemHeight: number;
  renderItem: (item: T, index: number) => ReactNode;
  /** Maximum height before virtualizing (default: 400) */
  maxHeight?: number;
  /** Key extractor for items */
  keyExtractor?: (item: T, index: number) => string;
  /** Empty state content */
  emptyContent?: ReactNode;
  className?: string;
}

interface RowData<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
}

/**
 * Virtualized list for long feeds - only renders visible items
 */
function VirtualizedListInner<T>({
  items,
  itemHeight,
  renderItem,
  maxHeight = 400,
  keyExtractor,
  emptyContent,
  className,
}: VirtualizedListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;
    
    const updateSize = () => {
      if (containerRef.current) {
        setContainerHeight(containerRef.current.offsetHeight || maxHeight);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, [maxHeight]);

  if (items.length === 0) {
    return emptyContent ? <>{emptyContent}</> : null;
  }

  // Don't virtualize small lists
  const totalHeight = items.length * itemHeight;
  if (totalHeight < maxHeight) {
    return (
      <div className={className}>
        {items.map((item, index) => (
          <div key={keyExtractor?.(item, index) ?? index}>
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    );
  }

  // Row component for virtualized list
  const Row = ({ 
    index, 
    style 
  }: { 
    ariaAttributes: {
      "aria-posinset": number;
      "aria-setsize": number;
      role: "listitem";
    };
    index: number;
    style: CSSProperties;
  } & RowData<T>): ReactElement => (
    <div style={style} key={keyExtractor?.(items[index], index) ?? index}>
      {renderItem(items[index], index)}
    </div>
  );

  return (
    <div 
      ref={containerRef} 
      className={className}
      style={{ height: Math.min(totalHeight, maxHeight) }}
    >
      <List
        rowComponent={Row}
        rowCount={items.length}
        rowHeight={itemHeight}
        rowProps={{ items, renderItem }}
        style={{ height: Math.min(totalHeight, maxHeight), width: '100%' }}
      />
    </div>
  );
}

export const VirtualizedList = memo(VirtualizedListInner) as typeof VirtualizedListInner;
export default VirtualizedList;
