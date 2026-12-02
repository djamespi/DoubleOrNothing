namespace DoubleOrNothing.Game;

public sealed class RunEconomy
{
    private static readonly int[] Vigs = [0, 200, 400, 700, 1_000];

    public GameRun Run { get; private set; } = new();

    public void Start() => Run = new();

    public static double Round(double value) => Math.Floor(value + 0.5);

    public static double VigFor(int night, double debt, int startDebt, int maxNights) =>
        night >= maxNights ? debt : Math.Max(50, Round(Vigs[night] * Math.Max(0.4, debt / startDebt) / 25) * 25);

    public static double MultiplierFor(int streak) => streak switch
    {
        >= 4 => 1.5,
        3 => 1.3,
        2 => 1.15,
        _ => 1
    };

    public double Settle(string tableId, double profit, string note)
    {
        var table = GameCatalog.Tables.Single(table => table.Id == tableId);
        if (Run.Hands <= 0 || Run.Ending is not null || table.Night > Run.Night)
        {
            return 0;
        }

        if (profit > 0)
        {
            profit = Round(profit * Run.StreakMultiplier * (Run.MarkerArmed ? 2 : 1));
            if (Run.MarkerArmed)
            {
                UseCharm("marker");
                Run.MarkerArmed = false;
            }
            Run.Streak++;
        }
        else if (profit < 0)
        {
            Run.Streak = 0;
        }

        Run.BestStreak = Math.Max(Run.BestStreak, Run.Streak);
        Run.Biggest = Math.Max(Run.Biggest, profit);
        Run.Cash = Math.Max(0, Run.Cash + profit);
        Run.Hands--;
        Run.Played++;
        Record($"{table.Name} · {note}", profit);
        return profit;
    }

    public void VisitTable(string id)
    {
        if (!Run.Tried.Contains(id) && GameCatalog.Tables.Any(t => t.Id == id && t.Night <= Run.Night))
        {
            Run.Tried.Add(id);
        }
    }

    public bool BuyCharm(string id)
    {
        var charm = GameCatalog.Charms.Single(item => item.Id == id);
        if (Run.Cash < charm.Cost)
        {
            return false;
        }

        Run.Cash -= charm.Cost;
        Run.Charms[id]++;
        Record($"Bought {charm.Name}", -charm.Cost);
        return true;
    }

    public bool UseCharm(string id)
    {
        if (!Run.Charms.TryGetValue(id, out var available) || available <= 0)
        {
            return false;
        }

        Run.Charms[id]--;
        return true;
    }

    public void ToggleMarker()
    {
        if (Run.Charms["marker"] > 0)
        {
            Run.MarkerArmed = !Run.MarkerArmed;
        }
    }

    public double Pawn(string id, bool atDawn)
    {
        var item = Run.Heirlooms.Find(item => item.Id == id && !item.Pawned);
        if (item is null)
        {
            return 0;
        }

        item.Pawned = true;
        Run.Cash += item.Value;
        Record(atDawn ? $"Vane took {item.Name.ToLowerInvariant()}" : $"Pawned {item.Name.ToLowerInvariant()}", item.Value);
        return item.Value;
    }

    public double PayPrincipal(double amount)
    {
        var paid = Math.Min(amount, Math.Min(Run.Cash, Run.Debt));
        if (paid <= 0)
        {
            return 0;
        }

        Run.Cash -= paid;
        Run.Debt -= paid;
        Record("Principal paydown", -paid);
        CheckPaidOff();
        return paid;
    }

    public bool PayDawn(double extra)
    {
        var vig = Run.VigDue;
        if (Run.Cash < vig)
        {
            return false;
        }

        var final = Run.Night == Run.MaxNights;
        extra = final ? 0 : Math.Clamp(extra, 0, Math.Min(Run.Cash - vig, Run.Debt));
        Run.Cash -= vig + extra;
        Run.Debt -= final ? vig : extra;
        Record(final ? "Final settlement" : extra > 0 ? "Vig + principal" : "Dawn vig", -(vig + extra));
        CheckPaidOff();
        return true;
    }

    public void NextNight()
    {
        if (Run.Night < Run.MaxNights && Run.Ending is null)
        {
            Run.Night++;
            Run.Hands = Run.HandsPerNight;
        }
    }

    public void End(string ending)
    {
        Run.Ending ??= ending;
    }

    public void GrowJackpot(double wager) => Run.Jackpot += Math.Max(5, Round(wager * 0.1));

    public void ResetJackpot() => Run.Jackpot = GameRun.BaseJackpot;

    private void CheckPaidOff()
    {
        if (Run.Debt <= 0)
        {
            End("free");
        }
    }

    private void Record(string what, double delta) => Run.Ledger.Add(new(Run.Night, what, delta));
}
