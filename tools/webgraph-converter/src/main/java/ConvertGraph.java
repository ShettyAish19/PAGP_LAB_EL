import it.unimi.dsi.webgraph.ImmutableGraph;
import it.unimi.dsi.webgraph.NodeIterator;
import it.unimi.dsi.webgraph.LazyIntIterator;

import java.io.BufferedOutputStream;
import java.io.FileOutputStream;
import java.io.IOException;

public class ConvertGraph {

    private static void writeIntLE(BufferedOutputStream out, int value)
            throws IOException {
        out.write(value & 0xFF);
        out.write((value >>> 8) & 0xFF);
        out.write((value >>> 16) & 0xFF);
        out.write((value >>> 24) & 0xFF);
    }

    public static void main(String[] args) throws Exception {
        if (args.length != 2) {
            System.out.println("Usage: ConvertGraph <graph-basename> <output.bin>");
            return;
        }

        String basename = args[0];
        String output = args[1];

        System.out.println("Loading graph: " + basename);
        ImmutableGraph graph = ImmutableGraph.loadOffline(basename);

        System.out.println("Vertices: " + graph.numNodes());
        System.out.println("Expected edges: " + graph.numArcs());

        long edgeCount = 0;

        try (BufferedOutputStream out =
                new BufferedOutputStream(new FileOutputStream(output), 1024 * 1024)) {

            NodeIterator nodes = graph.nodeIterator();

            while (nodes.hasNext()) {
                int src = nodes.nextInt();
                LazyIntIterator successors = nodes.successors();

                int dst;
                while ((dst = successors.nextInt()) != -1) {
                    writeIntLE(out, src);
                    writeIntLE(out, dst);
                    edgeCount++;
                }

                if (src % 500000 == 0) {
                    System.out.println("Processed vertex " + src);
                }
            }
        }

        System.out.println("Conversion complete.");
        System.out.println("Vertices: " + graph.numNodes());
        System.out.println("Edges written: " + edgeCount);
        System.out.println("Output: " + output);
        System.out.println("Expected file size: " + (edgeCount * 8) + " bytes");
    }
}
