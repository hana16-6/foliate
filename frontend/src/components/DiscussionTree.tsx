import OperationCard from '@/components/OperationCard';
import { getOperationColor, getOperationSymbol } from '@/utils/operation.utils';
import { Timeline } from 'antd';

interface DiscussionTreeProps {
  operations: TreeOperation[];
  onAddChild: (id: string) => void;
  onDelete: (id: string) => void;
}

const DiscussionTree = ({ operations, onAddChild, onDelete }: DiscussionTreeProps) => {
  if (!operations || operations.length === 0) {
    return null;
  }

  return (
    <Timeline
      mode="left"
      items={operations.map((operation) => {
        const symbol = getOperationSymbol(operation.operationType);
        const displaySymbol = symbol === '−' ? '-' : symbol;
        const color = getOperationColor(operation.operationType);

        return {
          dot: (
            <div
              style={{
                backgroundColor: color,
                color: '#fff',
                width: 32,
                height: 32,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                fontWeight: 700,
                padding: 17,
                marginRight: 10,
              }}
            >
              <span style={{ lineHeight: 1 }}>{displaySymbol}</span>
            </div>
          ),
          children: (
            <div className="mb-4">
              <OperationCard operation={operation} onAddChild={onAddChild} onDelete={onDelete} />
              {operation.children.length > 0 && (
                <div className="mt-4">
                  <DiscussionTree
                    operations={operation.children}
                    onAddChild={onAddChild}
                    onDelete={onDelete}
                  />
                </div>
              )}
            </div>
          ),
        };
      })}
    />
  );
};

export default DiscussionTree;
