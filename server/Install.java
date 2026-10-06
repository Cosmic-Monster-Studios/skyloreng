import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Properties;

/**
 * Skylore server installer. Run from the server folder with Java 21: {@code java Install.java}
 *
 * 1. Installs the NeoForge server named in skylore-pack.properties (skipped if already installed).
 * 2. Downloads every mod in skylore-mods.tsv into mods/, checking SHA-1 where one is listed.
 *    Jars already present with the right hash are kept, so re-running only fetches what is missing.
 *
 * Safe to run again after a pack update. It never deletes anything in mods/.
 */
public class Install {
    static final String MAVEN = System.getenv().getOrDefault(
            "SKYLORE_NEOFORGE_MAVEN", "https://maven.neoforged.net/releases");
    static final HttpClient HTTP = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.ALWAYS)
            .connectTimeout(Duration.ofSeconds(30))
            .build();

    public static void main(String[] args) throws Exception {
        Path root = Path.of("").toAbsolutePath();
        Properties pack = new Properties();
        try (InputStream in = Files.newInputStream(root.resolve("skylore-pack.properties"))) {
            pack.load(in);
        }
        String neo = pack.getProperty("neoforge.version");
        System.out.println("Skylore " + pack.getProperty("pack.version") + " server, NeoForge " + neo);

        installNeoForge(root, neo);
        int failed = downloadMods(root);
        if (failed > 0) {
            System.err.println(failed + " mod(s) could not be downloaded. Fix the network issue and run `java Install.java` again.");
            System.exit(1);
        }
        System.out.println("Install complete.");
    }

    static void installNeoForge(Path root, String neo) throws Exception {
        Path args = root.resolve("libraries/net/neoforged/neoforge/" + neo + "/unix_args.txt");
        if (Files.exists(args)) {
            System.out.println("NeoForge " + neo + " already installed");
            return;
        }
        Path installer = root.resolve("neoforge-" + neo + "-installer.jar");
        String url = MAVEN + "/net/neoforged/neoforge/" + neo + "/neoforge-" + neo + "-installer.jar";
        System.out.println("Downloading " + url);
        download(url, installer);

        // The NeoForge installer may write its own user_jvm_args.txt; keep the pack's.
        Path jvmArgs = root.resolve("user_jvm_args.txt");
        byte[] keep = Files.exists(jvmArgs) ? Files.readAllBytes(jvmArgs) : null;
        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        Process p = new ProcessBuilder(java, "-jar", installer.toString(), "--installServer")
                .directory(root.toFile())
                .inheritIO()
                .start();
        int code = p.waitFor();
        if (keep != null) Files.write(jvmArgs, keep);
        Files.deleteIfExists(installer);
        Files.deleteIfExists(root.resolve(installer.getFileName() + ".log"));
        if (code != 0 || !Files.exists(args)) throw new IllegalStateException("NeoForge installer failed (exit " + code + ")");
        System.out.println("NeoForge " + neo + " installed");
    }

    static int downloadMods(Path root) throws Exception {
        Path mods = Files.createDirectories(root.resolve("mods"));
        List<String[]> rows = new ArrayList<>();
        for (String line : Files.readAllLines(root.resolve("skylore-mods.tsv"))) {
            if (line.isBlank() || line.startsWith("#")) continue;
            rows.add(line.split("\t"));
        }
        int fetched = 0, kept = 0, failed = 0;
        for (String[] r : rows) {
            String sha1 = r[0], name = r[1];
            Path dest = mods.resolve(name);
            if (Files.exists(dest) && ("-".equals(sha1) || sha1.equalsIgnoreCase(sha1(dest)))) {
                kept++;
                continue;
            }
            boolean ok = false;
            for (int i = 2; i < r.length && !ok; i++) {
                try {
                    Path tmp = mods.resolve(name + ".part");
                    download(r[i], tmp);
                    if (!"-".equals(sha1) && !sha1.equalsIgnoreCase(sha1(tmp))) {
                        Files.delete(tmp);
                        throw new IOException("SHA-1 mismatch");
                    }
                    Files.move(tmp, dest, StandardCopyOption.REPLACE_EXISTING);
                    ok = true;
                } catch (Exception e) {
                    System.err.println("  " + name + ": " + e.getMessage() + " from " + r[i]);
                }
            }
            if (ok) {
                fetched++;
                System.out.println("  + " + name);
            } else {
                failed++;
            }
        }
        System.out.println("Mods: " + fetched + " downloaded, " + kept + " already present, " + failed + " failed");
        return failed;
    }

    static void download(String url, Path dest) throws Exception {
        HttpRequest req = HttpRequest.newBuilder(URI.create(url.replace(" ", "%20")))
                .header("User-Agent", "Skylore-Server-Installer")
                .timeout(Duration.ofMinutes(5))
                .build();
        HttpResponse<Path> res = HTTP.send(req, HttpResponse.BodyHandlers.ofFile(dest));
        if (res.statusCode() != 200) {
            Files.deleteIfExists(dest);
            throw new IOException("HTTP " + res.statusCode());
        }
    }

    static String sha1(Path file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-1");
        try (InputStream in = Files.newInputStream(file)) {
            byte[] buf = new byte[1 << 16];
            for (int n; (n = in.read(buf)) > 0; ) md.update(buf, 0, n);
        }
        return HexFormat.of().formatHex(md.digest());
    }
}
