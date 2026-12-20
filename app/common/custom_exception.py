import traceback
import sys


class CustomException(Exception):
    def __init__(self, message: str, error: Exception = None):
        detailed_message = self.get_detailed_error_message(message, error)
        super().__init__(detailed_message)

    @staticmethod
    def get_detailed_error_message(message: str, error: Exception = None):
        exc_type, exc_value, exc_tb = sys.exc_info()

        # Case 1: called inside except block
        if exc_tb is not None:
            file_name = exc_tb.tb_frame.f_code.co_filename
            line_number = exc_tb.tb_lineno

            return (
                f"Error: {message} | "
                f"File: {file_name} | "
                f"Line: {line_number} | "
                f"Original Error: {error}"
            )

        if error is not None:
            return (
                f"Error: {message} | "
                f"Original Error: {repr(error)} | "
                f"Traceback: {traceback.format_exc()}"
            )

        return f"Error: {message}"