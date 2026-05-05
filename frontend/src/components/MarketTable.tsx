export interface MarketProduct {
  id: string;
  title: string;
  price: string;
  estRevenue: string;
  imageUrl?: string;
}

interface MarketTableProps {
  data: MarketProduct[];
}

export default function MarketTable({ data }: MarketTableProps) {
  return (
    <div className="w-full overflow-x-auto border border-border/50 rounded-lg bg-background">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border/50 bg-background/50 text-foreground/70 text-sm font-light uppercase tracking-wider">
            <th className="px-6 py-4 font-normal">Product</th>
            <th className="px-6 py-4 font-normal">Title</th>
            <th className="px-6 py-4 font-normal">Price</th>
            <th className="px-6 py-4 font-normal text-right">Est. Revenue</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/30">
          {data.map((item, index) => (
            <tr key={item.id ?? index} className="hover:bg-foreground/[0.02] transition-colors">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="w-12 h-12 bg-border/50 rounded overflow-hidden">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-foreground/30 text-xs">No img</div>
                  )}
                </div>
              </td>
              <td className="px-6 py-4 text-foreground font-light max-w-[300px] truncate">
                {item.title}
              </td>
              <td className="px-6 py-4 text-foreground/80 font-mono text-sm">
                {item.price}
              </td>
              <td className="px-6 py-4 text-right text-foreground/90 font-mono text-sm">
                {item.estRevenue}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
