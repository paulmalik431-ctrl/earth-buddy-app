import { memo, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Flame, Snowflake, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

interface StreakEvent {
  event_date: string;
  event_source: string;
  streak_type: string;
}

interface StreakCalendarProps {
  className?: string;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 
                'July', 'August', 'September', 'October', 'November', 'December'];

export const StreakCalendar = memo(({ className }: StreakCalendarProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<StreakEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Fetch streak events for the current month
  useEffect(() => {
    const fetchEvents = async () => {
      setIsLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsLoading(false);
          return;
        }

        const startOfMonth = new Date(year, month, 1).toISOString().split('T')[0];
        const endOfMonth = new Date(year, month + 1, 0).toISOString().split('T')[0];

        const { data, error } = await supabase
          .from('streak_events')
          .select('event_date, event_source, streak_type')
          .eq('user_id', user.id)
          .gte('event_date', startOfMonth)
          .lte('event_date', endOfMonth);

        if (error) {
          console.error('Error fetching streak events:', error);
        } else {
          setEvents(data || []);
        }
      } catch (err) {
        console.error('Error in fetchEvents:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
  }, [year, month]);

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  // Get calendar grid
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  // Create event map for quick lookup
  const eventMap = new Map<string, StreakEvent[]>();
  events.forEach(event => {
    const existing = eventMap.get(event.event_date) || [];
    existing.push(event);
    eventMap.set(event.event_date, existing);
  });

  // Generate calendar days
  const calendarDays = [];
  
  // Empty cells for days before the first day of the month
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push({ day: null, date: null });
  }
  
  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarDays.push({ day, date: dateStr });
  }

  const getEventIcon = (dayEvents: StreakEvent[] | undefined) => {
    if (!dayEvents || dayEvents.length === 0) return null;
    
    const hasFreeze = dayEvents.some(e => e.event_source === 'freeze_consumed');
    const hasCheckin = dayEvents.some(e => e.event_source === 'checkin' || e.event_source === 'grace_window');
    const hasRecovery = dayEvents.some(e => e.event_source === 'recovery');
    
    if (hasFreeze) {
      return <Snowflake className="w-3 h-3 text-sky-400" />;
    }
    if (hasCheckin || hasRecovery) {
      return <Flame className="w-3 h-3 text-orange-500" />;
    }
    return null;
  };

  const isToday = (dateStr: string | null) => dateStr === todayStr;
  const isFuture = (dateStr: string | null) => dateStr ? dateStr > todayStr : false;
  const hasEvent = (dateStr: string | null) => dateStr ? eventMap.has(dateStr) : false;

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Activity Calendar</h3>
        </div>
        <Button variant="ghost" size="sm" onClick={goToToday}>
          Today
        </Button>
      </div>

      {/* Month navigation */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon-sm" onClick={goToPreviousMonth}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="font-medium text-foreground">
          {MONTHS[month]} {year}
        </span>
        <Button variant="ghost" size="icon-sm" onClick={goToNextMonth}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Calendar grid */}
      <div className="bg-card rounded-xl border border-border/50 p-3">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {DAYS.map(day => (
            <div key={day} className="text-center text-xs text-muted-foreground font-medium py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        {isLoading ? (
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="aspect-square flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((item, index) => (
              <div 
                key={index}
                className="aspect-square flex flex-col items-center justify-center"
              >
                {item.day !== null && (
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex flex-col items-center justify-center relative transition-colors',
                      isToday(item.date) && 'ring-2 ring-primary ring-offset-1 ring-offset-background',
                      hasEvent(item.date) && !isFuture(item.date) && 'bg-primary/10',
                      isFuture(item.date) && 'opacity-40'
                    )}
                  >
                    <span className={cn(
                      'text-xs font-medium',
                      isToday(item.date) ? 'text-primary' : 'text-foreground',
                      isFuture(item.date) && 'text-muted-foreground'
                    )}>
                      {item.day}
                    </span>
                    {item.date && getEventIcon(eventMap.get(item.date)) && (
                      <div className="absolute -bottom-0.5">
                        {getEventIcon(eventMap.get(item.date))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Flame className="w-3 h-3 text-orange-500" />
          <span>Mined</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Snowflake className="w-3 h-3 text-sky-400" />
          <span>Freeze used</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full ring-2 ring-primary" />
          <span>Today</span>
        </div>
      </div>
    </div>
  );
});

StreakCalendar.displayName = 'StreakCalendar';
