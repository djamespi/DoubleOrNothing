namespace DoubleOrNothing.Game;

public sealed class RunEconomy
{
    private const double PrincipalCreditRate = 0.25;
    private const int PrincipalCreditCap = 100;
    private static readonly int[] Vigs = [0, 200, 400, 700, 1_000];

    public GameRun Run { get; private set; } = new();

    public void Start() => Run = new();

    public RunCheckpoint CaptureCheckpoint() => new(
        1, Run.Night, Run.Cash, Run.Debt, Run.Streak, Run.BestStreak, Run.Biggest,
        Run.Played, Run.Jackpot, Run.MarkerArmed, [.. Run.Tried], new(Run.Charms),
        Run.Heirlooms.Where(item => item.Pawned).Select(item => item.Id).ToArray(), [.. Run.Ledger]);

    public bool TryRestoreCheckpoint(RunCheckpoint? checkpoint)
    {
        var run = new GameRun();
        if (checkpoint is null || checkpoint.Version != 1 || checkpoint.Night < 1 || checkpoint.Night > run.MaxNights ||
            !double.IsFinite(checkpoint.Cash) || checkpoint.Cash < 0 ||
            !double.IsFinite(checkpoint.Debt) || checkpoint.Debt <= 0 || checkpoint.Debt > run.StartDebt ||
            !double.IsFinite(checkpoint.Biggest) || checkpoint.Biggest < 0 ||
            !double.IsFinite(checkpoint.Jackpot) || checkpoint.Jackpot < GameRun.BaseJackpot ||
            checkpoint.Played < 0 || checkpoint.Played > (checkpoint.Night - 1) * run.HandsPerNight ||
            checkpoint.Streak < 0 || checkpoint.BestStreak < checkpoint.Streak || checkpoint.BestStreak > checkpoint.Played)
        {
            return false;
        }

        // A checkpoint from an older catalog starts with zero of any newly added charm.
        if (checkpoint.Charms is null ||
            checkpoint.Charms.Any(item => !run.Charms.ContainsKey(item.Key) || item.Value < 0) ||
            (checkpoint.MarkerArmed && checkpoint.Charms.GetValueOrDefault("marker") == 0) ||
            checkpoint.Tried is null || checkpoint.Tried.Any(id => !GameCatalog.Tables.Any(table => table.Id == id && table.Night <= checkpoint.Night)) ||
            checkpoint.Pawned is null || checkpoint.Pawned.Any(id => !run.Heirlooms.Any(item => item.Id == id)) ||
            checkpoint.Ledger is null || checkpoint.Ledger.Length == 0 || checkpoint.Ledger.Any(entry => entry is null ||
                entry.Night < 1 || entry.Night > checkpoint.Night || !double.IsFinite(entry.Delta) || string.IsNullOrWhiteSpace(entry.What) ||
                (entry.PrincipalCreditTableId is { } tableId && (entry.Delta >= 0 || entry.Delta < -PrincipalCreditCap ||
                    !GameCatalog.Tables.Any(table => table.Id == tableId && table.Night <= entry.Night)))))
        {
            return false;
        }

        run.Night = checkpoint.Night;
        run.Cash = checkpoint.Cash;
        run.Debt = checkpoint.Debt;
        run.Streak = checkpoint.Streak;
        run.BestStreak = checkpoint.BestStreak;
        run.Biggest = checkpoint.Biggest;
        run.Played = checkpoint.Played;
        run.Jackpot = checkpoint.Jackpot;
        run.MarkerArmed = checkpoint.MarkerArmed;
        run.Tried.AddRange(checkpoint.Tried.Distinct());
        foreach (var (id, count) in checkpoint.Charms)
        {
            run.Charms[id] = count;
        }
        foreach (var item in run.Heirlooms)
        {
            item.Pawned = checkpoint.Pawned.Contains(item.Id);
        }
        run.Ledger.Clear();
        run.Ledger.AddRange(checkpoint.Ledger);
        Run = run;
        return true;
    }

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
        AwardPrincipalCredit(table, profit);
        return profit;
    }

    private void AwardPrincipalCredit(TableSpec table, double profit)
    {
        if (profit <= 0 || Run.Debt <= 0 ||
            Run.Ledger.Any(entry => entry.Night == Run.Night && entry.PrincipalCreditTableId == table.Id))
        {
            return;
        }

        var credit = Math.Min(Run.Debt, Math.Min(PrincipalCreditCap, Math.Ceiling(profit * PrincipalCreditRate)));
        Run.Debt -= credit;
        Run.Ledger.Add(new(Run.Night, $"{table.Name} · Principal credit", -credit) { PrincipalCreditTableId = table.Id });
        CheckPaidOff();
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
