import { cn } from '../../utils/cn';

export const Card = ({ children, className, hover = true, padding = "p-6", ...props }) => {
  return (
    <div
      className={cn(
        "app-card overflow-hidden rounded-2xl border",
        hover && "transition-all duration-500 hover:shadow-hover hover:-translate-y-1",
        padding,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
