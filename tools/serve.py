"""Servidor local para desenvolvimento: igual a `python -m http.server`, mas diz
ao browser para nunca guardar ficheiros em cache. Assim, depois de mudar o
código, recarregar a página traz sempre a versão nova de todos os módulos.

Uso (na raiz do projeto):  python tools/serve.py [porta]
"""
import functools
import http.server
import os
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    # HTTP/1.1: o browser reaproveita ligações em vez de abrir uma por ficheiro
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # O jogo pede dezenas de módulos ao mesmo tempo; a fila por omissão (5)
    # recusava ligações e o jogo ficava parado em "A carregar…".
    request_queue_size = 128
    daemon_threads = True


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    handler = functools.partial(NoCacheHandler, directory=root)
    with Server(("", port), handler) as httpd:
        print(f"A servir {root} em http://localhost:{port} (sem cache)")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
