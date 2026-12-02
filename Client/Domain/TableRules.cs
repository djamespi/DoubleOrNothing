namespace DoubleOrNothing.Client.Domain;

public sealed record PlayingCard(string Rank, string Suit, int V);
public sealed record HandValue(int N, bool Soft);
public sealed record SlotPayout(int Three, double Two, string Name);
public sealed record SlotResult(string Kind, string? Sym, double Pay);
public sealed record DiceResult(int ChangedDie, int Skulls, int Best, int Climb, int Rung);

public static class TableRules
{
    private static readonly string[] Ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
    private static readonly string[] Suits = ["S", "H", "D", "C"];

    public static double[] DiceLadder { get; } = [1.4, 2, 3, 4.5, 6.5, 9, 13];
    public static int[] RatOdds { get; } = [3, 4, 5, 8, 12];
    public static int[] RouletteOrder { get; } = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
    public static HashSet<int> RouletteReds { get; } = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
    public static string[] SlotStrip { get; } = ["crown", "cherry", "bell", "seven", "clover", "bar", "cherry", "gem", "clover", "bell", "bar", "cherry", "gem", "seven", "clover", "bell"];
    public static IReadOnlyDictionary<string, SlotPayout> SlotPayouts { get; } = new Dictionary<string, SlotPayout>
    {
        ["crown"] = new(50, 5, "CROWN"),
        ["seven"] = new(25, 3, "SEVEN"),
        ["bar"] = new(20, 2, "BAR"),
        ["gem"] = new(15, 2, "GEM"),
        ["bell"] = new(10, 1, "BELL"),
        ["clover"] = new(8, 1, "CLOVER"),
        ["cherry"] = new(6, 1.5, "CHERRY")
    };

    public static PlayingCard DrawCard()
    {
        var rank = Random.Shared.Next(Ranks.Length);
        return new(Ranks[rank], Suits[Random.Shared.Next(Suits.Length)], rank + 2);
    }

    public static PlayingCard[] ShuffleShoe()
    {
        var shoe = Enumerable.Range(0, 4)
            .SelectMany(_ => Suits)
            .SelectMany(suit => Ranks.Select((rank, index) => new PlayingCard(rank, suit, index + 2)))
            .ToArray();
        Random.Shared.Shuffle(shoe.AsSpan());
        return shoe;
    }

    public static HandValue BlackjackTotal(string[] ranks)
    {
        var aces = ranks.Count(rank => rank == "A");
        var total = ranks.Sum(rank => rank switch
        {
            "A" => 11,
            "J" or "Q" or "K" => 10,
            _ => int.Parse(rank)
        });
        while (total > 21 && aces > 0)
        {
            total -= 10;
            aces--;
        }
        return new(total, aces > 0);
    }

    public static double BlackjackProfit(string result, double wager) => result switch
    {
        "natural" => RunEconomy.Round(wager * 1.5),
        "win" or "dbust" => wager,
        "push" => 0,
        "surrender" => -Math.Ceiling(wager / 2),
        _ => -wager
    };

    public static int[] RollDice(bool fever) => Enumerable.Range(0, fever ? 4 : 3)
        .Select(_ => Random.Shared.Next(1, 7)).ToArray();

    public static DiceResult EvaluateDice(int[] faces, int rung, bool fever, bool hasLoadedDie)
    {
        var skulls = faces.Count(face => face == 1);
        var changed = -1;
        if (skulls == 1 && hasLoadedDie)
        {
            changed = Array.IndexOf(faces, 1);
            faces[changed] = 6;
            skulls = 0;
        }

        if (skulls > 0)
        {
            return new(changed, skulls, 0, 0, rung);
        }

        var best = faces.GroupBy(face => face).Max(set => set.Count());
        var climb = (fever ? 2 : 1) + (best == 2 ? 1 : 0);
        var top = DiceLadder.Length - 1;
        return new(changed, 0, best, climb, best >= 3 ? top : Math.Min(top, rung + climb));
    }

    public static double DiceProfit(double wager, int rung) =>
        Math.Max(1, RunEconomy.Round(wager * DiceLadder[rung]) - wager);

    public static double HiLoOdds(int reachableRanks) => reachableRanks == 0
        ? 0 : Math.Max(1.05, RunEconomy.Round(0.94 * 12 / reachableRanks * 100) / 100);

    public static string HiLoResult(int current, int next, string guess) => (current, next, guess) switch
    {
        (_, _, "skip") => "skip",
        _ when current == next => "push",
        _ when (guess == "hi" ? next > current : next < current) => "win",
        _ => "loss"
    };

    public static double GrowHiLoPot(double pot, int current, string guess) =>
        RunEconomy.Round(pot * HiLoOdds(guess == "hi" ? 14 - current : current - 2));

    public static int[] ShuffleRatOdds()
    {
        var laneOdds = (int[])RatOdds.Clone();
        Random.Shared.Shuffle(laneOdds.AsSpan());
        return laneOdds;
    }

    public static int PickRaceWinner(int[] odds)
    {
        var roll = Random.Shared.NextDouble() * odds.Sum(odd => 1.0 / odd);
        for (var lane = 0; lane < odds.Length; lane++)
        {
            roll -= 1.0 / odds[lane];
            if (roll <= 0)
            {
                return lane;
            }
        }
        return odds.Length - 1;
    }

    public static double RatProfit(double wager, int odds, bool won) => won ? wager * (odds - 1) : -wager;

    public static int SpinWheel() => Random.Shared.Next(37);

    // Returns the net odds on a win. Zero means that the selected bet lost.
    public static int RoulettePayout(string id, int number)
    {
        if (id[0] == 'n')
        {
            return number == int.Parse(id.AsSpan(1)) ? 35 : 0;
        }
        if (number == 0)
        {
            return 0;
        }
        if (id[0] == 'd')
        {
            return int.Parse(id.AsSpan(1)) == (number - 1) / 12 ? 2 : 0;
        }

        var won = id switch
        {
            "e1-18" => number <= 18,
            "e19-36" => number >= 19,
            "eEVEN" => number % 2 == 0,
            "eODD" => number % 2 == 1,
            "eRED" => RouletteReds.Contains(number),
            "eBLACK" => !RouletteReds.Contains(number),
            _ => false
        };
        return won ? 1 : 0;
    }

    public static int[] SpinReels(double[] heldPositions) => heldPositions.Select(position =>
        position < 0 ? Random.Shared.Next(SlotStrip.Length) : WrapReel(position)).ToArray();

    public static SlotResult EvaluateSlots(int[] positions, double wager, double jackpot)
    {
        var symbols = positions.Select(position => SlotStrip[WrapReel(position)]).ToArray();
        if (symbols[0] == symbols[1] && symbols[1] == symbols[2])
        {
            var winsJackpot = symbols[0] == "crown";
            return new(winsJackpot ? "jackpot" : "three", symbols[0],
                RunEconomy.Round(wager * SlotPayouts[symbols[0]].Three + (winsJackpot ? jackpot : 0)));
        }

        var pair = symbols.GroupBy(symbol => symbol).FirstOrDefault(group => group.Count() == 2)?.Key;
        return pair is null
            ? new("none", null, 0)
            : new("two", pair, RunEconomy.Round(wager * SlotPayouts[pair].Two));
    }

    private static int WrapReel(double value)
    {
        var index = (int)RunEconomy.Round(value) % SlotStrip.Length;
        return index < 0 ? index + SlotStrip.Length : index;
    }
}
