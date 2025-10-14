from typing import List, Dict, Any, Optional
from crawler import Colors
import json
import csv
import os


class ReportGenerator:
    """Generates and prints detailed vulnerability and sensitive data reports."""

    def __init__(self):
        pass

    def print_status(self, message: str, status: str = "info") -> None:
        """Print colored status messages with standardized formatting."""
        color_map = {
            "info": Colors.BLUE,
            "success": Colors.GREEN,
            "warning": Colors.YELLOW,
            "error": Colors.RED,
            "vuln": f"{Colors.RED}{Colors.BOLD}",
            "advanced": Colors.PURPLE,
            "data": Colors.CYAN
        }
        prefix_map = {
            "info": "[+]",
            "success": "[+]",
            "warning": "[!]",
            "error": "[!]",
            "vuln": "[VULN]",
            "advanced": "[*]",
            "data": "[$]"
        }
        color = color_map.get(status, Colors.BLUE)
        prefix = prefix_map.get(status, "[+]")
        print(f"{color}{prefix} {message}{Colors.END}")

    def generate_report(
        self,
        vulnerabilities: List[Dict[str, Any]],
        sensitive_data: List[Dict[str, Any]],
        save_path: Optional[str] = None,
        export_json: bool = False,
        export_csv: bool = False
    ) -> None:
        """Generate and print a comprehensive vulnerability and sensitive data report."""
        divider = f"{Colors.CYAN}{'=' * 80}{Colors.END}"
        bold_cyan_title = f"{Colors.CYAN}{Colors.BOLD}ADVANCED API SECURITY SCAN REPORT{Colors.END}"

        print(f"\n{divider}\n{bold_cyan_title}\n{divider}")

        if not vulnerabilities:
            self.print_status("No vulnerabilities found! System appears secure.", "success")
            if save_path:
                self._save_to_file(save_path, vulnerabilities, sensitive_data)
            return

        self._print_summary(vulnerabilities)
        self._print_vulnerabilities(vulnerabilities)
        self._print_sensitive_data(sensitive_data)

        if save_path:
            self._save_to_file(save_path, vulnerabilities, sensitive_data)
        if export_json:
            self._export_json(save_path or "report.json", vulnerabilities, sensitive_data)
        if export_csv:
            self._export_csv(save_path or "report.csv", vulnerabilities, sensitive_data)

    def _print_summary(self, vulnerabilities: List[Dict[str, Any]]) -> None:
        """Print summary with severity counts and grouping by type."""
        severity_counts = {"High": 0, "Medium": 0, "Low": 0}
        for v in vulnerabilities:
            severity_counts[v["severity"]] = severity_counts.get(v["severity"], 0) + 1
        total_vulns = len(vulnerabilities)

        print(f"\n{Colors.BOLD}Summary:{Colors.END}")
        print(f"{Colors.RED}High: {severity_counts['High']}{Colors.END}")
        print(f"{Colors.YELLOW}Medium: {severity_counts['Medium']}{Colors.END}")
        print(f"{Colors.BLUE}Low: {severity_counts['Low']}{Colors.END}")
        print(f"{Colors.BOLD}Total: {total_vulns}{Colors.END}")

        vuln_by_type: Dict[str, List[Dict[str, Any]]] = {}
        for vuln in vulnerabilities:
            vuln_by_type.setdefault(vuln["type"], []).append(vuln)

        print(f"\n{Colors.BOLD}Vulnerabilities by Type:{Colors.END}")
        for vuln_type, vulns in vuln_by_type.items():
            severity_color = Colors.RED if any(v["severity"] == "High" for v in vulns) else \
                             Colors.YELLOW if any(v["severity"] == "Medium" for v in vulns) else \
                             Colors.BLUE
            print(f"{severity_color}{vuln_type}: {len(vulns)}{Colors.END}")

    def _print_vulnerabilities(self, vulnerabilities: List[Dict[str, Any]]) -> None:
        """Print detailed vulnerabilities."""
        self.print_status(f"\nFound {len(vulnerabilities)} vulnerabilit{'y' if len(vulnerabilities)==1 else 'ies'}:", "warning")
        for i, vuln in enumerate(vulnerabilities, 1):
            color = Colors.RED if vuln["severity"] == "High" else Colors.YELLOW if vuln["severity"] == "Medium" else Colors.BLUE
            print(f"\n{color}{i}. {vuln['type']} ({vuln['severity']}){Colors.END}")
            print(f"   URL: {vuln['url']}")
            print(f"   Method: {vuln['method']}")
            if vuln.get("params"):
                print(f"   Parameters: {vuln['params']}")
            evidence_preview = (vuln["evidence"][:200] + "...") if len(vuln["evidence"]) > 200 else vuln["evidence"]
            print(f"   Evidence: {evidence_preview}")

    def _print_sensitive_data(self, sensitive_data: List[Dict[str, Any]]) -> None:
        """Print sensitive data findings."""
        if not sensitive_data:
            return
        divider = f"{Colors.CYAN}{'=' * 80}{Colors.END}"
        print(f"\n{divider}")
        print(f"{Colors.CYAN}{Colors.BOLD}SENSITIVE DATA FINDINGS{Colors.END}")
        print(f"{divider}")

        # Deduplicate by value
        seen_values = set()
        for i, data in enumerate(sensitive_data, 1):
            if data['value'] in seen_values:
                continue
            seen_values.add(data['value'])
            value_preview = data["value"][:100] + ("..." if len(data["value"]) > 100 else "")
            print(f"\n{Colors.CYAN}{i}. {data['type']}{Colors.END}")
            print(f"   URL: {data['url']}")
            print(f"   Value: {value_preview}")

    def _save_to_file(self, path: str, vulnerabilities: List[Dict[str, Any]], sensitive_data: List[Dict[str, Any]]) -> None:
        """Save the report in plain text format."""
        with open(path, "w", encoding="utf-8") as file:
            file.write("=== ADVANCED API SECURITY SCAN REPORT ===\n\n")
            file.write(f"Total Vulnerabilities: {len(vulnerabilities)}\n")
            for v in vulnerabilities:
                file.write(f"- {v['type']} ({v['severity']}) | {v['url']} [{v['method']}]\n")
                if v.get('params'):
                    file.write(f"  Params: {v['params']}\n")
                file.write(f"  Evidence: {v['evidence'][:500]}\n\n")  # truncate long evidence

            if sensitive_data:
                file.write("\n--- SENSITIVE DATA FINDINGS ---\n")
                seen_values = set()
                for data in sensitive_data:
                    if data['value'] in seen_values:
                        continue
                    seen_values.add(data['value'])
                    file.write(f"- {data['type']} | {data['url']}\n  Value: {data['value'][:200]}\n\n")

        self.print_status(f"Report saved to {path}", "success")

    def _export_json(self, path: str, vulnerabilities: List[Dict[str, Any]], sensitive_data: List[Dict[str, Any]]) -> None:
        """Export report in JSON format."""
        data = {"vulnerabilities": vulnerabilities, "sensitive_data": sensitive_data}
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        self.print_status(f"Report exported as JSON to {path}", "success")

    def _export_csv(self, path: str, vulnerabilities: List[Dict[str, Any]], sensitive_data: List[Dict[str, Any]]) -> None:
        """Export report in CSV format (two separate files: _vulns.csv and _sensitive.csv)."""
        base, ext = os.path.splitext(path)
        vuln_path = f"{base}_vulns.csv"
        sens_path = f"{base}_sensitive.csv"

        # Vulnerabilities CSV
        with open(vuln_path, "w", newline="", encoding="utf-8") as csvfile:
            writer = csv.DictWriter(csvfile, fieldnames=["type", "severity", "url", "method", "params", "evidence"])
            writer.writeheader()
            for v in vulnerabilities:
                writer.writerow({k: v.get(k, "") for k in writer.fieldnames})
        self.print_status(f"Vulnerabilities exported as CSV to {vuln_path}", "success")

        # Sensitive data CSV
        with open(sens_path, "w", newline="", encoding="utf-8") as csvfile:
            writer = csv.DictWriter(csvfile, fieldnames=["type", "url", "value"])
            writer.writeheader()
            for d in sensitive_data:
                writer.writerow({k: d.get(k, "") for k in writer.fieldnames})
        self.print_status(f"Sensitive data exported as CSV to {sens_path}", "success")
