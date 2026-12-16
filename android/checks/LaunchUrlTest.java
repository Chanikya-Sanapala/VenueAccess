import com.venueaccess.launcher.LaunchUrl;

public class LaunchUrlTest {
    private static void equal(String actual, String expected) {
        if (!java.util.Objects.equals(actual, expected)) {
            throw new AssertionError("Unexpected result: " + actual);
        }
    }
    public static void main(String[] args) {
        equal(LaunchUrl.validate(" https://Venue.example.com ", false), "https://venue.example.com/");
        equal(LaunchUrl.validate("http://localhost:3000/", true), "http://localhost:3000/");
        equal(LaunchUrl.validate("http://127.0.0.1:3000/", false), null);
        equal(LaunchUrl.validate("http://10.0.2.2:3000/", true), null);
        equal(LaunchUrl.validate("https://venue.example.com/operations", false), null);
        equal(LaunchUrl.validate("https://name:secret@venue.example.com/", false), null);
        equal(LaunchUrl.validate("https://venue.example.com/?key=not-for-the-app", false), null);
        equal(LaunchUrl.validate("javascript:alert(1)", true), null);
        equal(LaunchUrl.validate("", true), null);
        System.out.println("PASS: nine Android launcher URL checks.");
    }
}
