import static net.sf.saxon.s9api.streams.Steps.descendant;

import de.kosit.validationtool.api.AcceptRecommendation;
import de.kosit.validationtool.api.Configuration;
import de.kosit.validationtool.api.InputFactory;
import de.kosit.validationtool.api.Result;
import de.kosit.validationtool.impl.DefaultCheck;
import de.kosit.validationtool.impl.xml.ProcessorProvider;
import java.io.PrintStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.TreeSet;
import java.util.stream.Stream;
import net.sf.saxon.s9api.XdmNode;

/**
 * Runs the KoSIT validator in one process through its public Java API.
 *
 * <p>Arguments: configuration folder, document folder, output file, number of warm-up rounds,
 * number of measured rounds.
 */
public class KositBenchmark {
    private static final String REPORT = "http://www.xoev.de/de/validator/varl/1";

    public static void main(String[] args) throws Exception {
        Path configuration = Path.of(args[0]);
        List<Path> files;
        try (Stream<Path> paths = Files.list(Path.of(args[1]))) {
            files = paths.sorted().toList();
        }
        int warmup = Integer.parseInt(args[3]);
        int rounds = Integer.parseInt(args[4]);

        var processor = ProcessorProvider.getProcessor();
        var check = new DefaultCheck(processor, Configuration
            .load(configuration.resolve("scenarios.xml").toUri(), configuration.toUri())
            .build(processor));

        try (PrintStream out = new PrintStream(args[2], "UTF-8")) {
            for (int round = 0; round < warmup + rounds; round++) {
                for (Path file : files) {
                    byte[] document = Files.readAllBytes(file);
                    long start = System.nanoTime();
                    Result result = check.checkInput(InputFactory.read(document, file.toString()));
                    double millis = (System.nanoTime() - start) / 1e6;
                    String name = file.getFileName().toString();
                    if (round >= warmup) out.println(String.join("\t", "time", name, Double.toString(millis)));
                    if (round == 0) out.println(String.join("\t", "result", name,
                        result.getAcceptRecommendation() == AcceptRecommendation.ACCEPTABLE ? "valid" : "invalid",
                        String.join(",", failedRules(result))));
                }
            }
        }
    }

    /** The Schematron rules that the report lists as errors, with the severity from the configuration. */
    private static TreeSet<String> failedRules(Result result) {
        TreeSet<String> rules = new TreeSet<>();
        for (XdmNode message : result.getReport().select(descendant(REPORT, "message")).asList()) {
            if (message.attribute("id").startsWith("val-sch") && message.attribute("level").equals("error")) {
                rules.add(message.attribute("code"));
            }
        }
        return rules;
    }
}
